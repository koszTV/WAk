import CryptoKit
import Foundation
import Security

/// Scripts of one revision. They come with the app or, later, from the same signed list that phones with Android use.
struct Pack {
    let revision: String, serial: Int, downloaded: Bool
    let files: [String: Data]
    var list: [[String: Any]] { (files["List.json"].flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [[String: Any]]) ?? [] }
}

/// Nothing runs unless the list carries the signature of WAk and every file has the sum named in it. Checked when downloaded and at every start.
@MainActor
final class Packs {
    struct Problem: LocalizedError { let errorDescription: String?; init(_ text: String) { errorDescription = text } }
    struct Index { let revision: String, serial: Int, minApk: Int, files: [String: String], data: Data, sig: Data }

    /// The version of the Android app whose bridge this app matches. Scripts that need a newer one are refused.
    static let level = 32
    /// These need Android itself: its notifications and its camera question.
    static let androidOnly: Set<String> = ["notify-bridge.js", "wak-notifications-v3.js", "call-camera.js"]
    private static let index = "https://raw.githubusercontent.com/koszTV/WAk/wak-packs/pack.json", raw = "https://raw.githubusercontent.com/koszTV/WAk/"
    /// The public certificate of WAk, the one inside every APK. There is no secret here.
    private static let certificate = "MIID7TCCAlWgAwIBAgIIGh922X0pO2QwDQYJKoZIhvcNAQEMBQAwJDEMMAoGA1UEChMDV0FrMRQwEgYDVQQDEwtXQWsgQW5kcm9pZDAgFw0yNjEyMjQyMjQ3MjVaGA8yMDU5MTEwMTIyNDcyNVowJDEMMAoGA1UEChMDV0FrMRQwEgYDVQQDEwtXQWsgQW5kcm9pZDCCAaIwDQYJKoZIhvcNAQEBBQADggGPADCCAYoCggGBAOT3w6QPF0QOcSHP1M9WFljoq61d27w+75rgTkudzwQNtYosC8NQv4Bi2nGrUJZrKU7q9I6oul6MZXX75wjkkIIbQN8dvldshxBRdch3BCl5l90FvjFRyMGdbofeBwQblUZzvzEs8+fFN7aPc14ScOgXJEwaxI4X3OR4cpWS3yzOvS+beQnVu3OOOpBYF0Wue8Vc3ZdwuhWVzfDfuTPMM+Kh6U4gby41sDmOCu/8cbGfRPM16Nt5nHxl9l/0jb0Ysu434Vae5y2Os+MFxuvuPdJOz0hQISitssc8nVYK9xrDIxfdTVFTVl2NR6rtJ9smlGbqqQPOJVFovnj/BAt8WvLDepodF6qJuZogzkzp8MNXObu9M8UNt4P9fhHNSCwM/GMxF9BuVFPgpGaKpFUuzVX/B+Sp78OZ7HTYoHd/hqQx/s/Xui2miMfpopJwHHL6EP6NqKa7rXG00ohdEOIsKGDS3vcIzzSpXvcEb5OcpY7AqqDg2ik5J3XSWX1rP49FaQIDAQABoyEwHzAdBgNVHQ4EFgQUtPSdOaRalHMDrU+xhOWc3DAbdEcwDQYJKoZIhvcNAQEMBQADggGBABuCwsI9/bC8hEgUCN8EX1AN3NPAWUujyVQa4jJRvxAuX3LUoF0epbRxWbnVGB4vr2mTR7fpgJ5rvyOSUYvPA1VVt98mKtbkGc1LVyuGkJ+nWppmIAu761Pxy98vGIkt8WGU2ggLGJs5MTPFSC4OHBKcj6WANYVe5kEXkeiC0J3+PPg99px2LXahV0ZS47lFsOAo649V8ARELu5aVrgz44wcn0gpbpIwYyHdywcGmAw2GZjrM1/BH8+SNx+zPF5puGPNt8uMDVG6WozgSl4mFSN4N5/DpRNqFs29AeKML2CY34nhFeS7dxxdzeIwZLzV5iUzhD0InUXqy8ApDKmhshCm7jbh3j9b37+YeCOwliJeM9JL9U/y/Q2EK/lGPKXMpjdVl77838FNGcl+PmVHe33lLafHIk+0rolBX5z9k7p1hVQYEnfD391EO0kKHWjDfQhIWThB+pGspd4raJwjSXmwRTAjmsf66UpVY9+kAnBNrJ8EaJARJklVmMj9KI2EkQ=="

    private let bundled: Pack
    private let place: URL
    private var next: Index?
    private(set) var now: Pack
    var tamper = "" // only the simulator sets it

    init() {
        let root = Bundle.main.bundleURL, folder = root.appendingPathComponent("plugins")
        var files: [String: Data] = [:]
        for url in (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? [] { files[url.lastPathComponent] = try? Data(contentsOf: url) }
        let about = (try? Data(contentsOf: root.appendingPathComponent("js/bundle.json"))).flatMap { try? JSONSerialization.jsonObject(with: $0) } as? [String: Any]
        var serial = about?["serial"] as? Int ?? 0
        #if targetEnvironment(simulator)
        if ProcessInfo.processInfo.environment["WAK_OLD"] != nil { // as if this app was built long ago
            serial = 0
            files["smooth.js"]?.append(Data("\n// old".utf8)); files["menu-fix.js"]?.append(Data("\n// old".utf8))
        }
        #endif
        let own = Pack(revision: about?["revision"] as? String ?? "", serial: serial, downloaded: false, files: files)
        bundled = own
        place = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0].appendingPathComponent("pack.json")
        now = own
        if let saved = try? Self.read(place), saved.serial > own.serial { now = saved }
    }

    // MARK: what the Hub asks for

    /// Reads the signed list. Returns what is new for an iPhone; no script is downloaded or run.
    func check() async throws -> [[String: String]] {
        // Until a new answer comes, the list verified before stays good: the button of the Hub still works after a lost connection.
        let found = try Self.open(try await fetch(Self.index, 2_000_000, "index"))
        guard found.serial > now.serial else { next = nil; return [] }
        guard found.minApk <= Self.level else { throw Problem("Nowe dodatki wymagają nowszego WAka. Wgraj nowy plik .ipa.") }
        let mine = now.files.mapValues(Self.sum)
        let changed = Set(found.files.filter { mine[$0.key] != $0.value && $0.key != "List.json" && !Self.androidOnly.contains($0.key) }.keys)
        if changed.isEmpty { next = nil; return [] }
        let list = try Self.catalog(try await file("List.json", found))
        next = found
        var out: [[String: String]] = [], base = false
        for item in list {
            guard let file = item["file"] as? String, changed.contains(file) else { continue }
            if item["optional"] as? Bool == true {
                out.append(["name": item["name"] as? String ?? file, "version": item["version"] as? String ?? "", "changes": item["changes"] as? String ?? ""])
            } else { base = true }
        }
        if base { out.insert(["name": "Podstawa WAka", "version": "", "changes": "Poprawki układu, pisania i panelu emotek"], at: 0) }
        return out
    }

    /// Downloads the revision found by check(), all or nothing. The page has to be loaded again to use it.
    func install() async throws {
        guard let found = next else { throw Problem("Najpierw sprawdź aktualizację") }
        var known: [String: Data] = [:], files: [String: Data] = [:]
        for data in Array(bundled.files.values) + Array(now.files.values) { known[Self.sum(data)] = data }
        for (name, sum) in found.files { if let data = known[sum] { files[name] = data } else { files[name] = try await file(name, found) } }
        let saved: [String: Any] = ["data": found.data.base64EncodedString(), "sig": found.sig.base64EncodedString(), "files": files.mapValues { $0.base64EncodedString() }]
        try FileManager.default.createDirectory(at: place.deletingLastPathComponent(), withIntermediateDirectories: true)
        let fresh = try Self.unpack(saved)
        try JSONSerialization.data(withJSONObject: saved).write(to: place, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        now = fresh
        next = nil
    }

    /// Back to the scripts that came with the app.
    func restore() {
        try? FileManager.default.removeItem(at: place)
        now = bundled
        next = nil
    }

    // MARK: checks

    nonisolated private static func sum(_ data: Data) -> String { SHA256.hash(data: data).map { String(format: "%02x", $0) }.joined() }
    nonisolated private static func fits(_ text: String, _ pattern: String) -> Bool { text.range(of: "^(" + pattern + ")$", options: .regularExpression) != nil }

    private static func open(_ envelope: Data) throws -> Index {
        guard let root = try? JSONSerialization.jsonObject(with: envelope) as? [String: Any],
              let data = (root["data"] as? String).flatMap({ Data(base64Encoded: $0) }), let sig = (root["sig"] as? String).flatMap({ Data(base64Encoded: $0) }) else { throw Problem("Nieczytelna lista dodatków") }
        return try open(data, sig)
    }
    private static func open(_ data: Data, _ sig: Data) throws -> Index {
        guard let der = Data(base64Encoded: certificate), let cert = SecCertificateCreateWithData(nil, der as CFData), let key = SecCertificateCopyKey(cert),
              SecKeyVerifySignature(key, .rsaSignatureMessagePKCS1v15SHA256, (Data("WAk script pack v1\n".utf8) + data) as CFData, sig as CFData, nil) else { throw Problem("Nieprawidłowy podpis paczki") }
        guard let root = try? JSONSerialization.jsonObject(with: data) as? [String: Any], root["format"] as? Int == 1,
              let revision = root["revision"] as? String, fits(revision, "[0-9a-f]{40}"), let serial = root["serial"] as? Int, let minApk = root["minApk"] as? Int,
              let files = root["files"] as? [String: String], (2...65).contains(files.count), files["List.json"] != nil,
              files.allSatisfy({ fits($0.key, "List\\.json|[A-Za-z0-9][A-Za-z0-9._-]{0,80}\\.js") && fits($0.value, "[0-9a-f]{64}") }) else { throw Problem("Nieprawidłowa lista dodatków") }
        return Index(revision: revision, serial: serial, minApk: minApk, files: files, data: data, sig: sig)
    }
    private static func catalog(_ data: Data) throws -> [[String: Any]] {
        guard let list = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]], (1...64).contains(list.count) else { throw Problem("Nieprawidłowa lista dodatków") }
        return list
    }
    private static func unpack(_ root: [String: Any]) throws -> Pack {
        guard let data = (root["data"] as? String).flatMap({ Data(base64Encoded: $0) }), let sig = (root["sig"] as? String).flatMap({ Data(base64Encoded: $0) }), let texts = root["files"] as? [String: String] else { throw Problem("Nieczytelna paczka") }
        let index = try open(data, sig)
        guard index.minApk <= level else { throw Problem("Paczka dla nowszego WAka") }
        var files: [String: Data] = [:]
        for (name, wanted) in index.files {
            guard let file = texts[name].flatMap({ Data(base64Encoded: $0) }), sum(file) == wanted, String(data: file, encoding: .utf8) != nil else { throw Problem("Niezgodna suma: " + name) }
            files[name] = file
        }
        for item in try catalog(files["List.json"] ?? Data()) { guard let name = item["file"] as? String, files[name] != nil else { throw Problem("Brak pliku w paczce") } }
        return Pack(revision: index.revision, serial: index.serial, downloaded: true, files: files)
    }
    private static func read(_ place: URL) throws -> Pack {
        guard let root = try JSONSerialization.jsonObject(with: Data(contentsOf: place)) as? [String: Any] else { throw Problem("Nieczytelna paczka") }
        return try unpack(root)
    }

    // MARK: network

    private let session: URLSession = {
        let config = URLSessionConfiguration.ephemeral
        config.timeoutIntervalForRequest = 15
        config.requestCachePolicy = .reloadIgnoringLocalCacheData
        config.httpAdditionalHeaders = ["User-Agent": "WAk-Plugin-Updater"]
        return URLSession(configuration: config)
    }()
    private func file(_ name: String, _ index: Index) async throws -> Data {
        let data = try await fetch(Self.raw + index.revision + "/plugins/" + name, 512 * 1024, "file")
        guard Self.sum(data) == index.files[name] else { throw Problem("Niezgodna suma: " + name) }
        return data
    }
    private func fetch(_ address: String, _ limit: Int, _ kind: String) async throws -> Data {
        guard let url = URL(string: address) else { throw Problem("Zły adres") }
        let data: Data, response: URLResponse
        do { (data, response) = try await session.data(from: url) } catch { throw Problem("Brak połączenia z serwerem dodatków") }
        guard let http = response as? HTTPURLResponse, http.statusCode == 200, response.url?.host == url.host else { throw Problem("Serwer dodatków odpowiedział błędem") }
        guard data.count <= limit else { throw Problem("Plik jest za duży") }
        guard tamper == kind else { return data }
        if kind == "file" { return data + Data(" ".utf8) }
        // One changed letter inside the signed part.
        var root = (try? JSONSerialization.jsonObject(with: data) as? [String: Any]) ?? [:]
        let inner = (root["data"] as? String).flatMap { Data(base64Encoded: $0) }.map { String(decoding: $0, as: UTF8.self) } ?? ""
        root["data"] = Data(inner.replacingOccurrences(of: "\"minApk\":25", with: "\"minApk\":24").utf8).base64EncodedString()
        return try JSONSerialization.data(withJSONObject: root)
    }
}
