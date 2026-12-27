import Foundation

/// Small private files of add-ons (notes, templates, settings). They survive logging out of WhatsApp and stay on this phone.
final class Store {
    private let folder: URL
    init() {
        folder = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("plugin-data")
        try? FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
    }

    /// Everything at once: the page needs the answers at the moment it asks.
    func all() -> [String: String] {
        var out: [String: String] = [:]
        for file in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] where file.pathExtension == "json" {
            // A file that cannot be read must not look like an empty one, or it would be overwritten.
            out[file.deletingPathExtension().lastPathComponent] = (try? String(contentsOf: file, encoding: .utf8)) ?? "unreadable"
        }
        return out
    }

    func set(_ name: String, _ value: String) -> Bool {
        guard name.range(of: "^[a-z][a-z0-9-]{0,39}$", options: .regularExpression) != nil, value.utf8.count <= 20_000_000 else { return false }
        return (try? Data(value.utf8).write(to: folder.appendingPathComponent(name + ".json"), options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])) != nil
    }
}
