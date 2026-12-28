import Foundation

enum Web {
    private static func json(_ base: String, _ q: [String: String]) async throws -> [String: Any] {
        var c = URLComponents(string: base)!
        c.queryItems = q.map { URLQueryItem(name: $0.key, value: $0.value) }
        var r = URLRequest(url: c.url!, timeoutInterval: 12)
        r.setValue("Jiko/1.0 (personal voice assistant)", forHTTPHeaderField: "User-Agent")
        let (d, _) = try await URLSession.shared.data(for: r)
        return (try JSONSerialization.jsonObject(with: d) as? [String: Any]) ?? [:]
    }

    static func weather(_ names: [String]) async throws -> String? {
        for n in names {
            let g = try await json("https://geocoding-api.open-meteo.com/v1/search", ["name": n, "count": "1", "language": "ka"])
            guard let r = (g["results"] as? [[String: Any]])?.first, let la = r["latitude"] as? Double, let lo = r["longitude"] as? Double else { continue }
            let w = try await json("https://api.open-meteo.com/v1/forecast", ["latitude": "\(la)", "longitude": "\(lo)", "timezone": "auto", "forecast_days": "1", "current": "temperature_2m,weather_code", "daily": "temperature_2m_max,temperature_2m_min,precipitation_probability_max"])
            guard let c = w["current"] as? [String: Any], let t = c["temperature_2m"] as? Double, let code = c["weather_code"] as? Int else { return nil }
            var s = "\(n): ახლა \(Int(t.rounded())) გრადუსია და \(sky(code))."
            if let d = w["daily"] as? [String: Any], let hi = (d["temperature_2m_max"] as? [Double])?.first, let lo = (d["temperature_2m_min"] as? [Double])?.first {
                s += " დღეს მაქსიმუმ \(Int(hi.rounded())), მინიმუმ \(Int(lo.rounded())) გრადუსი იქნება."
                if let p = (d["precipitation_probability_max"] as? [Int])?.first, p >= 30 { s += " ნალექის ალბათობა \(p) პროცენტია, ქოლგა გამოგადგება." }
            }
            return s
        }
        return nil
    }

    static func wiki(_ q: String) async throws -> (title: String, text: String)? {
        let j = try await json("https://ka.wikipedia.org/w/api.php", ["action": "query", "format": "json", "generator": "search", "gsrsearch": q, "gsrlimit": "3", "prop": "extracts", "exintro": "1", "explaintext": "1", "exlimit": "3", "redirects": "1"])
        let pages = ((j["query"] as? [String: Any])?["pages"] as? [String: [String: Any]] ?? [:]).values
            .sorted { ($0["index"] as? Int ?? 9) < ($1["index"] as? Int ?? 9) }
        for p in pages { if let t = p["title"] as? String, let x = p["extract"] as? String, x.count > 40 { return (t, brief(x)) } }
        return nil
    }
}
