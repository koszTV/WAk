import AVFoundation
import UIKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    var window: UIWindow?

    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        // Voice messages play aloud also with the silent switch; music of other apps keeps playing until then.
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers)
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.backgroundColor = .black
        window?.rootViewController = WebController()
        window?.makeKeyAndVisible()
        return true
    }
}
