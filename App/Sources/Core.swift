import Foundation

// Language logic with no iPhone code in it, so it can be tested anywhere.

func norm(_ s: String) -> String {
    let t = s.lowercased().unicodeScalars.map { CharacterSet.alphanumerics.contains($0) ? Character($0) : " " }
    return String(t).split(separator: " ").joined(separator: " ")
}

func editDistance(_ a: String, _ b: String) -> Int {
    let x = Array(a), y = Array(b)
    if x.isEmpty { return y.count }
    if y.isEmpty { return x.count }
    var p = Array(0...y.count)
    for i in 1...x.count {
        var q = [i]
        for j in 1...y.count { q.append(min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (x[i - 1] == y[j - 1] ? 0 : 1))) }
        p = q
    }
    return p[y.count]
}

func likeness(_ a: String, _ b: String) -> Double {
    let n = max(a.count, b.count)
    return n == 0 ? 1 : 1 - Double(editDistance(a, b)) / Double(n)
}

struct Hit { var score: Double; var at: Int; var size: Int; var words: [String]
    var before: String { words[..<at].joined(separator: " ") }
    var after: String { words[(at + size)...].joined(separator: " ") }
}

/// Finds a phrase in what was heard, forgiving small hearing mistakes.
func find(_ text: String, _ phrases: [String]) -> Hit? {
    let w = norm(text).split(separator: " ").map(String.init)
    var best: Hit?
    for ph in phrases.map(norm) where !ph.isEmpty {
        let k = ph.split(separator: " ").count
        guard w.count >= k else { continue }
        for i in 0...(w.count - k) {
            let s = likeness(w[i..<(i + k)].joined(separator: " "), ph)
            let need = ph.count <= 3 ? 1.0 : ph.count <= 5 ? 0.75 : 0.68
            if s >= need, s > (best?.score ?? 0) { best = Hit(score: s, at: i, size: k, words: w) }
        }
    }
    return best
}

func findWake(_ text: String, _ phrases: [String]) -> Hit? {
    let w = norm(text).split(separator: " ").map(String.init), all = phrases.map(norm)
    for (i, x) in w.enumerated() where all.contains(x) || x.contains("ჯიქო") { return Hit(score: 1, at: i, size: 1, words: w) }
    guard let h = find(text, phrases) else { return nil }
    // one wrong letter is fine, but it has to start like the name does
    let first = h.words[h.at].first ?? " "
    return all.contains { $0.first == first } || "ჩჟძ".contains(first) ? h : nil
}

enum Act: String, CaseIterable, Codable {
    case wake, stop, sleep, quiet, flip, scan, gallery, settings, photo, video, search, remember
    var title: String {
        switch self {
        case .wake: return "გააღვიძე"
        case .photo: return "გადაიღე ფოტო"
        case .video: return "დაიწყე ვიდეო"
        case .stop: return "გააჩერე ვიდეო"
        case .scan: return "დაასკანერე, რასაც ხედავს"
        case .search: return "მოძებნე (მერე თქვი, რა)"
        case .remember: return "დაიმახსოვრე (მერე თქვი, რა)"
        case .flip: return "გადაატრიალე კამერა"
        case .gallery: return "გახსენი ფოტოები"
        case .settings: return "გახსენი პარამეტრები"
        case .quiet: return "გამორთე ან ჩართე ხმა"
        case .sleep: return "დახურე"
        }
    }
    var phrases: [String] {
        switch self {
        case .wake: return ["ჯიქო", "ჯიკო", "ჯიქკო", "ჩიქო"]
        case .photo: return ["გადაიღე", "სურათი", "ფოტო", "ფოტო გადაიღე"]
        case .video: return ["ჩაწერე", "ვიდეო", "ვიდეო ჩაწერე"]
        case .stop: return ["შეწყვიტე", "გაჩერდი", "გააჩერე", "სტოპ"]
        case .scan: return ["დაასკანერე", "რას ხედავ", "რა ჩანს"]
        case .search: return ["მოძებნე", "მოძებნე ინტერნეტში"]
        case .remember: return ["დაიმახსოვრე"]
        case .flip: return ["გადაატრიალე", "შეცვალე კამერა"]
        case .gallery: return ["გალერეა", "ფოტოები"]
        case .settings: return ["პარამეტრები"]
        case .quiet: return ["გაჩუმდი", "ხმა გამორთე", "ხმა ჩართე"]
        case .sleep: return ["დაიძინე", "დაიხურე", "კარგად იყავი"]
        }
    }
}

private let fillers: Set<String> = ["გთხოვ", "ახლა", "ერთი", "აბა", "მოდი", "შეგიძლია", "ჩემი", "მე", "კიდევ", "მაშინ", "კაი", "კარგი", "ხო", "რა", "უნდა", "მინდა"]

enum Command: Equatable { case act(Act), search(String), remember(String), none }

func command(_ text: String, codes: [Act: [String]]) -> Command {
    let list = { (a: Act) in codes[a] ?? a.phrases }
    let w = norm(text).split(separator: " ").map(String.init)
    guard let first = w.first else { return .none }
    let rest = w.dropFirst().joined(separator: " ")
    if first.hasPrefix("მოძებნ") { return .search(rest) }
    if let h = find(text, list(.search)), h.at == 0 { return .search(h.after) }
    if let h = find(text, list(.remember)), h.at == 0 {
        var r = h.after; if r.hasPrefix("რომ ") { r = String(r.dropFirst(4)) }
        return .remember(r)
    }
    var best: (Act, Double)?
    for a in Act.allCases where ![.wake, .search, .remember].contains(a) {
        guard let h = find(text, list(a)) else { continue }
        let extra = (h.words[..<h.at] + h.words[(h.at + h.size)...]).filter { !fillers.contains($0) }.count
        if extra <= 1, h.score > (best?.1 ?? 0) { best = (a, h.score) }
    }
    return best.map { .act($0.0) } ?? .none
}

// MARK: numbers

private let small: [String] = ["ნული", "ერთი", "ორი", "სამი", "ოთხი", "ხუთი", "ექვსი", "შვიდი", "რვა", "ცხრა", "ათი", "თერთმეტი", "თორმეტი", "ცამეტი", "თოთხმეტი", "თხუთმეტი", "თექვსმეტი", "ჩვიდმეტი", "თვრამეტი", "ცხრამეტი"]
private let twenties = ["", "ოც", "ორმოც", "სამოც", "ოთხმოც"]
private let hundreds = ["", "ას", "ორას", "სამას", "ოთხას", "ხუთას", "ექვსას", "შვიდას", "რვაას", "ცხრაას"]

func words(_ n: Int) -> String {
    if n < 0 { return "მინუს " + words(-n) }
    if n < 20 { return small[n] }
    if n < 100 { let r = n % 20; return twenties[n / 20] + (r == 0 ? "ი" : "და" + small[r]) }
    if n < 1000 { let r = n % 100; return hundreds[n / 100] + (r == 0 ? "ი" : " " + words(r)) }
    if n < 1_000_000 {
        let t = n / 1000, r = n % 1000
        return (t == 1 ? "" : words(t) + " ") + (r == 0 ? "ათასი" : "ათას " + words(r))
    }
    if n < 1_000_000_000 {
        let m = n / 1_000_000, r = n % 1_000_000
        return words(m) + (r == 0 ? " მილიონი" : " მილიონ " + words(r))
    }
    return String(n).map { small[Int(String($0)) ?? 0] }.joined(separator: " ")
}

private let numberWords: [String: Int] = {
    var d: [String: Int] = [:]
    for n in 0..<100 { let w = words(n); d[w] = n; if w.hasSuffix("ი") { d[String(w.dropLast())] = n } }
    for h in 1...9 { d[hundreds[h]] = h * 100; d[hundreds[h] + "ი"] = h * 100 }
    d["ათას"] = 1000; d["ათასი"] = 1000; d["მილიონ"] = 1_000_000; d["მილიონი"] = 1_000_000
    return d
}()

private func wordValue(_ w: String) -> Int? {
    if let n = Int(w) { return n }
    if let n = numberWords[w] { return n }
    for s in ["ზე", "ს", "ის", "თან", "ით"] where w.hasSuffix(s) {
        let b = String(w.dropLast(s.count))
        if let n = Int(b) ?? numberWords[b] { return n }
    }
    return nil
}

func number(_ w: [String]) -> Int? {
    guard !w.isEmpty else { return nil }
    var total = 0, cur = 0
    for x in w {
        guard let v = wordValue(x) else { return nil }
        if v == 1000 || v == 1_000_000 { total += max(cur, 1) * v; cur = 0 } else { cur += v }
    }
    return total + cur
}

/// "რამდენია თორმეტი გამრავლებული რვაზე" -> 96
func calculate(_ text: String) -> String? {
    var t = " " + text.lowercased() + " "
    for (a, b) in [("×", " გამრავლებული "), ("*", " გამრავლებული "), ("+", " პლუს "), ("÷", " გაყოფილი "), ("/", " გაყოფილი "), (" - ", " მინუს ")] { t = t.replacingOccurrences(of: a, with: b) }
    let w = norm(t).split(separator: " ").map(String.init)
    let ops: [(String, [String])] = [("*", ["გამრავლებული", "გაამრავლე", "ჯერ"]), ("/", ["გაყოფილი", "გაყავი"]), ("+", ["პლუს", "მიმატებული", "დამატებული"]), ("-", ["მინუს", "გამოკლებული"])]
    for (i, x) in w.enumerated() {
        guard i > 0, let op = ops.first(where: { $0.1.contains { likeness($0, x) >= 0.8 } })?.0 else { continue }
        var a: Int?, b: Int?
        for s in 0..<i { if let n = number(Array(w[s..<i])) { a = n; break } }
        for e in stride(from: w.count, to: i + 1, by: -1) { if let n = number(Array(w[(i + 1)..<e])) { b = n; break } }
        guard let p = a, let q = b else { continue }
        switch op {
        case "*": let (r, o) = p.multipliedReportingOverflow(by: q); return o ? nil : words(r)
        case "+": return words(p + q)
        case "-": return words(p - q)
        default:
            if q == 0 { return "ნულზე გაყოფა არ შეიძლება, ეს მეც ვიცი" }
            return p % q == 0 ? words(p / q) : words(p / q) + " და ნაშთი " + words(p % q)
        }
    }
    return nil
}

// MARK: making text easy to say

private let latin: [(String, String)] = [("sch", "შ"), ("sh", "შ"), ("ch", "ჩ"), ("th", "თ"), ("ph", "ფ"), ("ck", "კ"), ("ee", "ი"), ("oo", "უ"), ("a", "ა"), ("b", "ბ"), ("c", "კ"), ("d", "დ"), ("e", "ე"), ("f", "ფ"), ("g", "გ"), ("h", "ჰ"), ("i", "ი"), ("j", "ჯ"), ("k", "კ"), ("l", "ლ"), ("m", "მ"), ("n", "ნ"), ("o", "ო"), ("p", "პ"), ("q", "ქ"), ("r", "რ"), ("s", "ს"), ("t", "ტ"), ("u", "უ"), ("v", "ვ"), ("w", "ვ"), ("x", "ქს"), ("y", "ი"), ("z", "ზ")]

func isGeorgian(_ s: String) -> Bool { s.unicodeScalars.contains { (0x10D0...0x10FF).contains($0.value) } }

func sayable(_ s: String) -> String {
    if !isGeorgian(s), s.contains(where: { $0.isASCII && $0.isLetter }) { return s }
    var t = s.replacingOccurrences(of: #"https?://\S+"#, with: "", options: .regularExpression)
    t = t.replacingOccurrences(of: #"[*_#`]"#, with: "", options: .regularExpression)
    t = t.replacingOccurrences(of: "%", with: " პროცენტი").replacingOccurrences(of: "°", with: " გრადუსი")
    var out = "", digits = ""
    func flush() { if !digits.isEmpty { out += digits.count < 10 ? words(Int(digits) ?? 0) : digits; digits = "" } }
    for c in t { if c.isASCII, c.isNumber { digits.append(c) } else { flush(); out.append(c) } }
    flush()
    for (a, b) in latin { out = out.replacingOccurrences(of: a, with: b, options: .caseInsensitive) }
    return out
}

func sentences(_ s: String) -> [String] {
    var r: [String] = [], cur = ""
    for c in s { cur.append(c); if ".!?\n".contains(c), cur.count > 24 { r.append(cur); cur = "" } }
    if !norm(cur).isEmpty { r.append(cur) }
    return r.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter { !norm($0).isEmpty }
}

/// The first sentences of an encyclopedia entry, without the brackets nobody wants read aloud.
func brief(_ s: String, limit: Int = 320) -> String {
    var t = s, last = ""
    while t != last { last = t; t = t.replacingOccurrences(of: #"\s*\([^()]*\)"#, with: "", options: .regularExpression) }
    t = t.replacingOccurrences(of: #"\s*\[[^\[\]]*\]"#, with: "", options: .regularExpression)
    // a stop only ends a sentence when the word before it is a real word, so "დ. 1172 წ." stays whole
    var out = "", cur = ""
    let c = Array(t)
    for (i, ch) in c.enumerated() {
        cur.append(ch)
        let word = cur.dropLast().split(separator: " ").last ?? ""
        if ".!?\n".contains(ch), word.count > 3 || ch == "\n", i + 1 >= c.count || c[i + 1].isWhitespace {
            if !out.isEmpty, out.count + cur.count > limit { return out.trimmingCharacters(in: .whitespacesAndNewlines) }
            out += cur; cur = ""
        }
    }
    let r = (out + (out.count + cur.count <= limit || out.isEmpty ? cur : "")).trimmingCharacters(in: .whitespacesAndNewlines)
    return r
}

// MARK: what is being asked

func nameSaid(_ text: String) -> String? {
    let w = norm(text).split(separator: " ").map(String.init)
    guard let i = w.firstIndex(where: { likeness($0, "მქვია") >= 0.8 }), !w.contains("რა"), !w.contains("როგორ") else { return nil }
    if i > 0, w[i - 1] != "მე" { return w[i - 1] }
    if i + 1 < w.count { return w[i + 1] }
    return nil
}

func asksName(_ text: String) -> Bool { let t = norm(text); return t.contains("რა მქვია") || t.contains("ჩემი სახელი რა") || t.contains("რა არის ჩემი სახელი") }
func asksTime(_ text: String) -> Bool { let t = norm(text); return t.contains("რომელი საათი") || t.contains("რა დრო") || t.contains("რომელია საათი") }
func asksDate(_ text: String) -> Bool { let t = norm(text); return t.contains("რა რიცხვი") || t.contains("რომელი რიცხვი") || t.contains("რა დღეა") || t.contains("რა დღე არის") }
func asksWeather(_ text: String) -> Bool { norm(text).split(separator: " ").contains { likeness(String($0), "ამინდი") >= 0.7 || likeness(String($0), "ამინდია") >= 0.7 || $0.hasPrefix("ტემპერატურ") || $0 == "ცივა" || $0 == "წვიმს" || $0 == "თოვს" } }

/// "თბილისში" -> possible city names to look up
func cityNames(_ text: String) -> [String] {
    let w = norm(text).split(separator: " ").map(String.init)
    for (i, x) in w.enumerated().reversed() where x.count > 4 && x.hasSuffix("ში") {
        let b = String(x.dropLast(2)), v = "აეიოუ".contains(b.last ?? " ")
        if ["დღე", "სახლ", "ქუჩა", "გარე"].contains(b) { continue }
        var r = v ? [b] : [b + "ი", b]
        if i > 0, w[i - 1].count > 2, !fillers.contains(w[i - 1]), !["ამინდია", "ამინდი", "დღეს", "ხვალ", "არის", "როგორი", "ახლა"].contains(w[i - 1]) { r = r.map { w[i - 1] + " " + $0 } + r }
        return r
    }
    return []
}

func topic(_ text: String) -> String? {
    let t = norm(text)
    for p in ["ვინ არის", "ვინ იყო", "ვინაა", "რა არის", "რა იყო", "ვინ არიან", "რას ნიშნავს", "მომიყევი", "მითხარი"] {
        if let r = t.range(of: p) {
            var x = String(t[r.upperBound...]).trimmingCharacters(in: .whitespaces)
            if x.isEmpty { x = String(t[..<r.lowerBound]).trimmingCharacters(in: .whitespaces) }
            if x.hasSuffix(" შესახებ") { x = String(x.dropLast(8)) }
            let first = x.split(separator: " ").first.map(String.init) ?? ""
            if x.count > 2, !["ეს", "ის", "იქ", "აქ", "ამ", "ხუმრობა", "რამე", "ჩემი", "შენი"].contains(first) { return x }
            return nil
        }
    }
    return nil
}

func sky(_ code: Int) -> String {
    switch code {
    case 0: return "მოწმენდილი ცაა"
    case 1, 2: return "ცოტა ღრუბელია"
    case 3: return "მოღრუბლულია"
    case 45, 48: return "ნისლია"
    case 51...57: return "ჟინჟღლავს"
    case 61...67, 80...82: return "წვიმს"
    case 71...77, 85, 86: return "თოვს"
    case 95...99: return "ჭექა-ქუხილია"
    default: return "ამინდი ცვალებადია"
    }
}
