import AVFoundation
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    private var cover: UIView?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Voice messages play aloud also with the silent switch; music of other apps keeps playing until then.
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers)
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.backgroundColor = .black
        window?.rootViewController = WebController()
        window?.makeKeyAndVisible()
        return true
    }

    // The list of recent apps shows a plain card in the colour of the lock screen, not the chat.
    func applicationDidEnterBackground(_ application: UIApplication) {
        guard let window, cover == nil else { return }
        let card = UIView(frame: window.bounds)
        card.backgroundColor = UIColor(red: 9 / 255, green: 13 / 255, blue: 26 / 255, alpha: 1)
        card.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        window.addSubview(card)
        cover = card
    }
    func applicationWillEnterForeground(_ application: UIApplication) {
        cover?.removeFromSuperview()
        cover = nil
    }
}
