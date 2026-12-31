import AVFoundation
import Capacitor
import Speech
import UIKit

/// Turns speech into text on the device only. Where iOS cannot do that for the language, dictation is not offered; audio never goes to a server.
@objc(DictationPlugin)
class DictationPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DictationPlugin"
    let jsName = "Dictation"
    let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "availability", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "cancel", returnType: CAPPluginReturnPromise)
    ]

    /// Everything that belongs to one dictation; used on the main thread only.
    private final class Session {
        let id: String
        let recognizer: SFSpeechRecognizer
        let engine = AVAudioEngine()
        let request = SFSpeechAudioBufferRecognitionRequest()
        var task: SFSpeechRecognitionTask?
        var before: (category: AVAudioSession.Category, mode: AVAudioSession.Mode, options: AVAudioSession.CategoryOptions)?
        var tapped = false
        var stopping = false

        init(id: String, recognizer: SFSpeechRecognizer) {
            self.id = id
            self.recognizer = recognizer
        }
    }

    private var session: Session?
    private var recognizers: [String: SFSpeechRecognizer] = [:]

    override func load() {
        let center = NotificationCenter.default
        center.addObserver(self, selector: #selector(enteredBackground), name: UIApplication.didEnterBackgroundNotification, object: nil)
        center.addObserver(self, selector: #selector(interrupted(_:)), name: AVAudioSession.interruptionNotification, object: nil)
        center.addObserver(self, selector: #selector(inputChanged(_:)), name: .AVAudioEngineConfigurationChange, object: nil)
    }

    private func recognizer(_ locale: String) -> SFSpeechRecognizer? {
        if let known = recognizers[locale] { return known }
        let made = SFSpeechRecognizer(locale: Locale(identifier: locale))
        recognizers[locale] = made
        return made
    }

    @objc func availability(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let recognizer = self.recognizer(call.getString("locale") ?? "") else { return call.resolve(["state": "unavailable"]) }
            if recognizer.supportsOnDeviceRecognition { return call.resolve(["state": self.state(recognizer)]) }
            // A new recognizer can need a moment until it knows about the languages on the device.
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { call.resolve(["state": self.state(recognizer)]) }
        }
    }

    private func state(_ recognizer: SFSpeechRecognizer) -> String {
        guard recognizer.supportsOnDeviceRecognition else { return "missing-language" }
        let speech = SFSpeechRecognizer.authorizationStatus()
        if speech == .denied || speech == .restricted || AVAudioSession.sharedInstance().recordPermission == .denied { return "permission-denied" }
        return recognizer.isAvailable ? "available" : "unavailable"
    }

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            self.end()
            guard let id = call.getString("sessionId"), let recognizer = self.recognizer(call.getString("locale") ?? "") else { return call.reject("unavailable") }
            guard recognizer.supportsOnDeviceRecognition else { return call.reject("language") }
            let session = Session(id: id, recognizer: recognizer)
            self.session = session
            SFSpeechRecognizer.requestAuthorization { status in
                DispatchQueue.main.async {
                    guard self.session === session else { return call.reject("cancelled") }
                    guard status == .authorized else { return self.refuse(call, "denied") }
                    AVAudioSession.sharedInstance().requestRecordPermission { granted in
                        DispatchQueue.main.async {
                            guard self.session === session else { return call.reject("cancelled") }
                            guard granted else { return self.refuse(call, "denied") }
                            guard recognizer.isAvailable else { return self.refuse(call, "unavailable") }
                            self.listen(session, call)
                        }
                    }
                }
            }
        }
    }

    private func refuse(_ call: CAPPluginCall, _ code: String) {
        end()
        call.reject(code)
    }

    private func listen(_ session: Session, _ call: CAPPluginCall) {
        let request = session.request
        request.requiresOnDeviceRecognition = true
        request.shouldReportPartialResults = true
        request.taskHint = .dictation
        let audio = AVAudioSession.sharedInstance()
        do {
            session.before = (audio.category, audio.mode, audio.categoryOptions)
            try audio.setCategory(.record, mode: .default)
            try audio.setActive(true)
            let input = session.engine.inputNode
            let format = input.outputFormat(forBus: 0)
            // Without a usable microphone installTap would end the app.
            guard format.sampleRate > 0, format.channelCount > 0 else { return refuse(call, "busy") }
            input.installTap(onBus: 0, bufferSize: 1024, format: format) { buffer, _ in request.append(buffer) }
            session.tapped = true
            session.engine.prepare()
            try session.engine.start()
        } catch {
            return refuse(call, "busy")
        }
        session.task = session.recognizer.recognitionTask(with: request) { [weak self] result, error in
            DispatchQueue.main.async { self?.heard(session, result, error) }
        }
        call.resolve()
        report(session, "started")
    }

    private func heard(_ session: Session, _ result: SFSpeechRecognitionResult?, _ error: Error?) {
        guard self.session === session else { return }
        if let result {
            // After a pause iOS begins a new text; the metadata mark the end of the one before.
            report(session, result.isFinal ? "final" : "partial", [
                "text": result.bestTranscription.formattedString,
                "settles": result.speechRecognitionMetadata != nil
            ])
            if result.isFinal {
                end()
                return report(session, "ended")
            }
        }
        guard let error = error as NSError? else { return }
        let silent = error.domain == "kAFAssistantErrorDomain" && [203, 1110].contains(error.code)
        end()
        if session.stopping { report(session, "ended") } else { report(session, "error", ["code": silent ? "nothing" : "unavailable"]) }
    }

    @objc func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if let session = self.session, session.id == call.getString("sessionId") { self.finish(session) }
            call.resolve()
        }
    }

    @objc func cancel(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            if self.session?.id == call.getString("sessionId") { self.end() }
            call.resolve()
        }
    }

    /// The microphone closes at once; the last words are still being recognised.
    private func finish(_ session: Session) {
        guard !session.stopping else { return }
        session.stopping = true
        closeMicrophone(session)
        session.request.endAudio()
        if session.task == nil {
            end()
            report(session, "ended")
        }
    }

    private func closeMicrophone(_ session: Session) {
        if session.tapped { session.engine.inputNode.removeTap(onBus: 0) }
        session.tapped = false
        session.engine.stop()
        guard let before = session.before else { return }
        session.before = nil
        let audio = AVAudioSession.sharedInstance()
        try? audio.setActive(false, options: .notifyOthersOnDeactivation)
        // Speech output and recordings of the page expect the session as it was.
        try? audio.setCategory(before.category, mode: before.mode, options: before.options)
    }

    private func end() {
        guard let session else { return }
        self.session = nil
        closeMicrophone(session)
        session.task?.cancel()
    }

    private func report(_ session: Session, _ kind: String, _ more: [String: Any] = [:]) {
        notifyListeners("dictation", data: more.merging(["sessionId": session.id, "kind": kind]) { _, new in new })
    }

    @objc private func enteredBackground() {
        end()
    }

    @objc private func interrupted(_ note: Notification) {
        guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt, AVAudioSession.InterruptionType(rawValue: raw) == .began else { return }
        DispatchQueue.main.async {
            guard let session = self.session, session.tapped else { return }
            self.end()
            self.report(session, "error", ["code": "busy"])
        }
    }

    /// Headphones plugged in or out: the engine has stopped, what was said up to then counts.
    @objc private func inputChanged(_ note: Notification) {
        DispatchQueue.main.async {
            guard let session = self.session, session.tapped, note.object as? AVAudioEngine === session.engine, !session.engine.isRunning else { return }
            self.finish(session)
        }
    }
}
