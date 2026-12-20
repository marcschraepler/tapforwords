import UIKit
import WebKit
import Capacitor

class ViewController: CAPBridgeViewController {
    override func router() -> Router {
        return Seitenrouter()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(DruckenPlugin())
        bridge?.registerPluginInstance(DarstellungPlugin())
        bridge?.webView?.backgroundColor = Darstellung.grund
        bridge?.webView?.scrollView.backgroundColor = Darstellung.grund
        // Wie in der installierten Web-App: Wischen vom Rand geht zurück.
        bridge?.webView?.allowsBackForwardNavigationGestures = true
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

/// Dialoge, Tastatur und `prefers-color-scheme` folgen der Wahl in der App. Sie liegt zusätzlich hier, weil das Fenster vor der Seite steht.
enum Darstellung {
    private static let schluessel = "darstellung"
    static let grund = UIColor { merkmale in
        merkmale.userInterfaceStyle == .dark
            ? UIColor(red: 0x12 / 255, green: 0x18 / 255, blue: 0x20 / 255, alpha: 1)
            : UIColor(red: 0xF2 / 255, green: 0xF2 / 255, blue: 0xF7 / 255, alpha: 1)
    }

    static var stil: UIUserInterfaceStyle {
        switch UserDefaults.standard.string(forKey: schluessel) {
        case "dunkel": return .dark
        case "system": return .unspecified
        default: return .light
        }
    }

    static func merke(_ wahl: String) {
        UserDefaults.standard.set(wahl, forKey: schluessel)
    }
}

@objc(DarstellungPlugin)
class DarstellungPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DarstellungPlugin"
    let jsName = "Darstellung"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "setze", returnType: CAPPluginReturnPromise)]

    @objc func setze(_ call: CAPPluginCall) {
        Darstellung.merke(call.getString("wahl") ?? "hell")
        DispatchQueue.main.async {
            self.bridge?.webView?.window?.overrideUserInterfaceStyle = Darstellung.stil
            call.resolve()
        }
    }
}

@objc(DruckenPlugin)
class DruckenPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "DruckenPlugin"
    let jsName = "Drucken"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "drucken", returnType: CAPPluginReturnPromise)]

    @objc func drucken(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard UIPrintInteractionController.isPrintingAvailable, let webView = self.bridge?.webView else { return call.reject("unavailable") }
            let druck = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = "Tap for Words"
            druck.printInfo = info
            druck.printFormatter = webView.viewPrintFormatter()
            // Abbrechen gilt als erledigt. Ohne Anzeige ruft das System den Abschluss nicht auf.
            let offen = druck.present(animated: true) { _, _, fehler in
                if let fehler { call.reject("print failed", nil, fehler) } else { call.resolve() }
            }
            if !offen { call.reject("not presented") }
        }
    }
}
