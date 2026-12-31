import UIKit
import WebKit
import Capacitor

class ViewController: CAPBridgeViewController {
    override func router() -> Router {
        return PageRouter()
    }

    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(PrintPlugin())
        bridge?.registerPluginInstance(AppearancePlugin())
        bridge?.registerPluginInstance(DictationPlugin())
        bridge?.webView?.backgroundColor = AppearanceSetting.background
        bridge?.webView?.scrollView.backgroundColor = AppearanceSetting.background
        // As in the installed web app: swiping from the edge goes back.
        bridge?.webView?.allowsBackForwardNavigationGestures = true
    }
}

/// Capacitor serves the start page for every path without a file extension; Astro has its own index.html per page.
struct PageRouter: Router {
    var basePath: String = ""

    func route(for path: String) -> String {
        if !URL(fileURLWithPath: path).pathExtension.isEmpty {
            return basePath + path
        }
        let folder = path.hasSuffix("/") ? String(path.dropLast()) : path
        return basePath + folder + "/index.html"
    }
}

/// Dialogs, keyboard and `prefers-color-scheme` follow the choice in the app. It is also stored here because the window exists before the page.
enum AppearanceSetting {
    private static let key = "darstellung"
    static let background = UIColor { traits in
        traits.userInterfaceStyle == .dark
            ? UIColor(red: 0x12 / 255, green: 0x18 / 255, blue: 0x20 / 255, alpha: 1)
            : UIColor(red: 0xF2 / 255, green: 0xF2 / 255, blue: 0xF7 / 255, alpha: 1)
    }

    static var style: UIUserInterfaceStyle {
        switch UserDefaults.standard.string(forKey: key) {
        case "dunkel": return .dark
        case "hell": return .light
        default: return .unspecified
        }
    }

    static func remember(_ choice: String) {
        UserDefaults.standard.set(choice, forKey: key)
    }
}

@objc(AppearancePlugin)
class AppearancePlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "AppearancePlugin"
    let jsName = "Appearance"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise)]

    @objc func set(_ call: CAPPluginCall) {
        AppearanceSetting.remember(call.getString("choice") ?? "system")
        DispatchQueue.main.async {
            self.bridge?.webView?.window?.overrideUserInterfaceStyle = AppearanceSetting.style
            call.resolve()
        }
    }
}

@objc(PrintPlugin)
class PrintPlugin: CAPPlugin, CAPBridgedPlugin {
    let identifier = "PrintPlugin"
    let jsName = "Print"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "print", returnType: CAPPluginReturnPromise)]

    @objc func print(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard UIPrintInteractionController.isPrintingAvailable, let webView = self.bridge?.webView else { return call.reject("unavailable") }
            let controller = UIPrintInteractionController.shared
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = "Tap for Words"
            controller.printInfo = info
            controller.printFormatter = webView.viewPrintFormatter()
            // Cancelling counts as done. Without presentation the system does not call the completion handler.
            let presented = controller.present(animated: true) { _, _, error in
                if let error { call.reject("print failed", nil, error) } else { call.resolve() }
            }
            if !presented { call.reject("not presented") }
        }
    }
}
