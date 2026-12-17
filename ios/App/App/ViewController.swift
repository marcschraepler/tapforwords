import UIKit
import WebKit
import Capacitor

class ViewController: CAPBridgeViewController {
    override func router() -> Router {
        return Seitenrouter()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(DruckenPlugin())
    }
}

/// Capacitor liefert für jeden Pfad ohne Dateiendung die Startseite; Astro hat je Seite eine eigene index.html.
struct Seitenrouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        if !URL(fileURLWithPath: path).pathExtension.isEmpty {
            return basePath + path
        }
        let ordner = path.hasSuffix("/") ? String(path.dropLast()) : path
        return basePath + ordner + "/index.html"
    }
}

@objc(DruckenPlugin)
class DruckenPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DruckenPlugin"
    let jsName = "Drucken"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "drucken", returnType: CAPPluginReturnPromise)]

    @objc func drucken(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let webView = self.bridge?.webView else { return call.reject("no web view") }
            let druck = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = "Tap for Words"
            druck.printInfo = info
            druck.printFormatter = webView.viewPrintFormatter()
            druck.present(animated: true, completionHandler: nil)
            call.resolve()
        }
    }
}
