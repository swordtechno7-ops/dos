import AVFoundation
import CoreLocation
import CoreMotion
import SwiftUI

extension Color {
    static let glow = Color(red: 0.70, green: 0.53, blue: 1)
    static let deep = Color(red: 0.48, green: 0.17, blue: 1)
    static let hot = Color(red: 1, green: 0.31, blue: 0.26)
    static let dim = Color(red: 0.66, green: 0.58, blue: 0.80)
    static let pane = Color(red: 0.04, green: 0.024, blue: 0.07)
}

final class Senses: NSObject, ObservableObject, CLLocationManagerDelegate {
    private let motion = CMMotionManager(), compass = CLLocationManager()
    private(set) var pitch: Double?, roll = 0.0, heading: Double?
    func start() {
        if motion.isDeviceMotionAvailable, !motion.isDeviceMotionActive {
            motion.deviceMotionUpdateInterval = 1 / 30
            motion.startDeviceMotionUpdates(to: .main) { [weak self] d, _ in
                guard let g = d?.gravity else { return }
                self?.pitch = asin(max(-1, min(1, g.z))) * 180 / .pi
                self?.roll = atan2(g.x, -g.y)
            }
        }
        if CLLocationManager.headingAvailable() { compass.delegate = self; compass.startUpdatingHeading() }
    }
    func stop() { motion.stopDeviceMotionUpdates(); compass.stopUpdatingHeading(); pitch = nil }
    func locationManager(_ m: CLLocationManager, didUpdateHeading h: CLHeading) { heading = h.magneticHeading }
}

struct Preview: UIViewRepresentable {
    let session: AVCaptureSession
    final class V: UIView { override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self } }
    func makeUIView(context: Context) -> V {
        let v = V(); let l = v.layer as! AVCaptureVideoPreviewLayer
        l.session = session; l.videoGravity = .resizeAspectFill; return v
    }
    func updateUIView(_ v: V, context: Context) {}
}

struct RootView: View {
    @EnvironmentObject var j: Jiko
    @ObservedObject var camera: Camera
    var body: some View {
        ZStack {
            Color.black.ignoresSafeArea()
            if j.mode == .hud { HUDView(camera: camera) } else { IdleView() }
            if j.flash { Color.white.ignoresSafeArea() }
            if let t = j.toast {
                VStack { Text(t).multilineTextAlignment(.center).padding(.horizontal, 18).padding(.vertical, 11).background(Color(red: 0.12, green: 0.06, blue: 0.24), in: RoundedRectangle(cornerRadius: 14)).padding(.top, 78); Spacer() }.padding(.horizontal, 24).transition(.opacity)
            }
        }
        .foregroundStyle(.white)
        .animation(.easeOut(duration: 0.25), value: j.toast)
        .sheet(item: $j.sheet) { _ in SettingsView(model: j.model).environmentObject(j).preferredColorScheme(.dark) }
    }
}

struct IdleView: View {
    @EnvironmentObject var j: Jiko
    @Environment(\.accessibilityReduceMotion) var calm
    var body: some View {
        VStack(spacing: 16) {
            Spacer()
            Button { j.wake("") } label: {
                ZStack {
                    TimelineView(.animation(minimumInterval: 1 / 30, paused: calm)) { t in
                        Canvas { g, s in idleRing(g, s, calm ? 0 : t.date.timeIntervalSinceReferenceDate, j.hearing ? 1 : 0.35) }
                    }
                    Text("ჯიქო").font(.system(size: 76, weight: .bold))
                }
                .frame(width: 350, height: 350)
            }
            .buttonStyle(.plain).accessibilityLabel("გახსენი ჯიქო")
            Spacer()
            Text(j.mood == .loading ? "ვემზადები…" : j.micDenied ? "მიკროფონი გამორთულია. ჩართე iPhone-ის პარამეტრებში." : "გისმენ. თქვი „ჯიქო“.")
                .foregroundStyle(Color.dim).multilineTextAlignment(.center)
            Button("სიტყვები და პარამეტრები") { j.sheet = .settings }
                .padding(.horizontal, 20).frame(minHeight: 46).overlay(Capsule().stroke(Color.glow.opacity(0.4))).foregroundStyle(Color.glow)
        }
        .padding(24)
        .background(RadialGradient(colors: [Color.deep.opacity(0.35), .clear], center: .center, startRadius: 10, endRadius: 420).ignoresSafeArea())
    }
}

private func arc(_ g: GraphicsContext, _ c: CGPoint, _ r: Double, _ a: Double, _ b: Double, _ w: Double, _ o: Double, _ col: Color = .glow) {
    var p = Path(); p.addArc(center: c, radius: r, startAngle: .radians(a), endAngle: .radians(b), clockwise: false)
    g.stroke(p, with: .color(col.opacity(o)), lineWidth: w)
}
private func idleRing(_ g: GraphicsContext, _ s: CGSize, _ t: Double, _ e: Double) {
    let c = CGPoint(x: s.width / 2, y: s.height / 2), r = 138.0, T = Double.pi * 2
    arc(g, c, r, 0, T, 1.2, 0.5)
    for i in 0..<3 { let a = t * 0.3 + Double(i) * T / 3; arc(g, c, r * 0.93, a, a + 1.5, 7, 0.9) }
    for i in 0..<60 { let a = Double(i) * T / 60 - t * 0.08; arc(g, c, r * 1.09, a, a + 0.025, i % 5 == 0 ? 12 : 6, 0.4 + e * 0.5) }
    arc(g, c, r * 1.2, -t * 0.2, -t * 0.2 + 2.2, 2, 0.7); arc(g, c, r * 1.2, .pi - t * 0.2, .pi - t * 0.2 + 1.2, 2, 0.7)
}

struct HUDView: View {
    @EnvironmentObject var j: Jiko
    @ObservedObject var camera: Camera
    @StateObject private var senses = Senses()
    @Environment(\.accessibilityReduceMotion) var calm
    @State private var typed = ""
    @FocusState private var typing: Bool

    var body: some View {
        ZStack {
            if camera.on { Preview(session: camera.session).ignoresSafeArea() }
            RadialGradient(colors: [.clear, Color.deep.opacity(0.38)], center: .init(x: 0.5, y: 0.4), startRadius: 180, endRadius: 620).ignoresSafeArea().allowsHitTesting(false)
            LinearGradient(stops: [.init(color: .black.opacity(0.8), location: 0), .init(color: .clear, location: 0.22), .init(color: .clear, location: 0.48), .init(color: Color.pane.opacity(0.95), location: 0.85)], startPoint: .top, endPoint: .bottom).ignoresSafeArea().allowsHitTesting(false)
            TimelineView(.animation(minimumInterval: 1 / 30)) { t in
                Canvas { g, s in draw(g, s, t.date) }
            }.ignoresSafeArea().allowsHitTesting(false).accessibilityHidden(true)
            VStack(spacing: 10) { top; Spacer(); if camera.denied { denied; Spacer() }; bottom }.padding(.horizontal, 16).padding(.vertical, 8)
        }
        .onAppear { senses.start() }.onDisappear { senses.stop() }
    }

    private var top: some View {
        HStack(alignment: .top) {
            VStack(alignment: .leading, spacing: 0) {
                TimelineView(.everyMinute) { Text($0.date, format: .dateTime.hour().minute()).font(.system(size: 26, weight: .medium)).monospacedDigit() }
                Text(j.mood.rawValue).foregroundStyle(j.mood == .recording ? Color.hot : .glow)
            }
            Spacer()
            icon("viewfinder", "დაასკანერე") { j.act(.scan) }
            icon("arrow.triangle.2.circlepath.camera", "გადაატრიალე კამერა") { j.act(.flip) }
            icon(j.settings.speak ? "speaker.wave.2" : "speaker.slash", "ხმა") { j.act(.quiet) }
            icon("xmark", "დახურვა") { j.sleep() }
        }
    }
    private var denied: some View {
        VStack(spacing: 12) {
            Text("კამერა გამორთულია.")
            Button("ჩართე პარამეტრებში") { if let u = URL(string: UIApplication.openSettingsURLString) { UIApplication.shared.open(u) } }.foregroundStyle(Color.glow).frame(minHeight: 44)
        }
    }
    private var bottom: some View {
        VStack(alignment: .leading, spacing: 10) {
            if !j.reply.isEmpty {
                ViewThatFits(in: .vertical) { replyText; ScrollView { replyText } }.frame(maxHeight: 230)
            }
            if !j.heard.isEmpty { Text(j.heard).font(.subheadline).foregroundStyle(Color.dim).lineLimit(1) }
            HStack(spacing: 8) {
                TextField("", text: $typed, prompt: Text("ჰკითხე ჯიქოს…").foregroundColor(.dim)).focused($typing).submitLabel(.send).onSubmit(send)
                    .padding(.horizontal, 18).frame(height: 48).background(.black.opacity(0.65), in: Capsule()).overlay(Capsule().stroke(Color.glow.opacity(0.4)))
                icon("arrow.right", "გაგზავნა", send)
            }
            HStack {
                Button { j.act(.gallery) } label: {
                    Group { if let i = camera.last { Image(uiImage: i).resizable().scaledToFill() } else { Image(systemName: "photo") } }
                        .frame(width: 48, height: 48).background(.black.opacity(0.55)).clipShape(Circle()).overlay(Circle().stroke(Color.glow.opacity(0.4)))
                }.foregroundStyle(Color.glow).accessibilityLabel("ფოტოები")
                Spacer(); icon("camera", "ფოტოს გადაღება") { j.act(.photo) }; Spacer()
                Button { j.tapCore() } label: {
                    Image(systemName: j.mood == .speaking || j.mood == .thinking || j.mood == .searching ? "stop.fill" : "mic.fill").font(.system(size: 28)).frame(width: 78, height: 78)
                        .background(Color.deep.opacity(j.hearing ? 1 : 0.75), in: Circle()).overlay(Circle().stroke(Color.glow, lineWidth: 2)).shadow(color: .deep, radius: j.hearing ? 26 : 14)
                }.accessibilityLabel("დაელაპარაკე ჯიქოს")
                Spacer()
                icon(camera.recordingSince == nil ? "video" : "stop.fill", "ვიდეო", hot: camera.recordingSince != nil) { j.act(camera.recordingSince == nil ? .video : .stop) }
                Spacer(); icon("slider.horizontal.3", "პარამეტრები") { j.sheet = .settings }
            }
        }
    }
    private var replyText: some View { Text(j.reply).font(.system(size: 19)).shadow(color: .black, radius: 4).frame(maxWidth: .infinity, alignment: .leading).textSelection(.enabled) }
    private func send() { let t = typed.trimmingCharacters(in: .whitespaces); typing = false; typed = ""; if !t.isEmpty { j.handle(findWake(t, j.settings.phrases(.wake)).map { $0.after.isEmpty ? t : $0.after } ?? t) } }
    private func icon(_ n: String, _ label: String, hot: Bool = false, _ f: @escaping () -> Void) -> some View {
        Button(action: f) { Image(systemName: n).font(.system(size: 18)).frame(width: 48, height: 48).background(hot ? Color.hot : .black.opacity(0.55), in: Circle()).overlay(Circle().stroke(Color.glow.opacity(hot ? 0 : 0.4))) }
            .foregroundStyle(hot ? .white : Color.glow).accessibilityLabel(label)
    }

    /// Every reading here is measured by the phone. Nothing is made up.
    private func draw(_ g: GraphicsContext, _ s: CGSize, _ date: Date) {
        let t = calm ? 0 : date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: 10000), T = Double.pi * 2
        let b = calm ? 1 : min(1, max(0, date.timeIntervalSince(j.opened) / 1.1)), e = 1 - pow(1 - b, 3)
        let busy = j.mood == .thinking || j.mood == .searching, sp = busy ? 3.0 : 1, rec = camera.recordingSince
        let c = CGPoint(x: s.width / 2, y: s.height * 0.37), beat = j.mood == .speaking && !calm ? 1 + 0.05 * sin(t * 13) * sin(t * 5) : 1
        let r = min(s.width, s.height) * 0.25 * (2 - e), col = rec == nil ? Color.glow : .hot
        for k in [-1.0, 1] {
            var p = Path(); let x = c.x + k * (s.width / 2 - 8)
            p.move(to: .init(x: x, y: s.height * 0.18)); p.addQuadCurve(to: .init(x: x, y: s.height * 0.56), control: .init(x: x - k * 18, y: s.height * 0.37))
            g.stroke(p, with: .color(.glow.opacity(0.55 * e)), lineWidth: 1.4)
        }
        for i in 0..<4 { let a = t * 0.18 * sp + Double(i) * T / 4 + 0.2; arc(g, c, r * beat, a, a + 0.95, 2.4, 0.85 * e, col) }
        arc(g, c, r * 0.9, -t * 0.3 * sp, -t * 0.3 * sp + T * 0.3 * e, 1.2, 0.7 * e, col)
        for i in 0..<72 where Double(i + 1) / 72 <= e { let a = Double(i) * T / 72; arc(g, c, r * 1.1, a, a + 0.018, i % 6 == 0 ? 9 : 4, 0.5, col) }
        var x = Path()
        for (a, d) in [(-10.0, 0.0), (3, 0), (0, -10), (0, 3)] { x.move(to: .init(x: c.x + a, y: c.y + d)); x.addLine(to: .init(x: c.x + a + (d == 0 ? 7 : 0), y: c.y + d + (d == 0 ? 0 : 7))) }
        g.stroke(x, with: .color(col.opacity(0.9 * e)), lineWidth: 1.4)
        if let p = senses.pitch {
            var h = g; h.translateBy(x: c.x, y: c.y); h.rotate(by: .radians(max(-1.2, min(1.2, senses.roll))))
            let o = max(-r * 0.7, min(r * 0.7, p * 3)); var l = Path()
            for k in [-1.0, 1] { l.move(to: .init(x: k * r * 0.28, y: o)); l.addLine(to: .init(x: k * r * 0.78, y: o)); l.addLine(to: .init(x: k * r * 0.78, y: o + 7)) }
            h.stroke(l, with: .color(.glow.opacity(0.8 * e)), lineWidth: 1.4)
        }
        if let h = senses.heading {
            let y = s.height * 0.165, names = [0: "ჩ", 45: "ჩა", 90: "ა", 135: "სა", 180: "ს", 225: "სდ", 270: "დ", 315: "ჩდ"], base = (h / 5).rounded() * 5
            for d in stride(from: -50.0, through: 50, by: 5) {
                let v = (Int(base + d) + 360) % 360, px = c.x + (d - (h - base)) * s.width * 0.0075, f = e * (1 - abs(d) / 60)
                var p = Path(); p.move(to: .init(x: px, y: y)); p.addLine(to: .init(x: px, y: y + (v % 45 == 0 ? 9 : 5)))
                g.stroke(p, with: .color(.glow.opacity(f)), lineWidth: 1.4)
                if let n = names[v] { g.draw(Text(n).font(.system(size: 14)).foregroundColor(.white.opacity(f)), at: .init(x: px, y: y + 20)) }
            }
        }
        if camera.on || !camera.spots.isEmpty {
            let small = { (q: String) in Text(q).font(.system(size: 13)).foregroundColor(.white.opacity(0.95 * e)) }
            g.draw(small("სინათლე \(camera.light)%"), at: .init(x: 22, y: s.height * 0.55), anchor: .leading)
            g.draw(small("მოძრაობა \(camera.motion)%"), at: .init(x: s.width - 22, y: s.height * 0.55), anchor: .trailing)
            let h = max(s.height, s.width / camera.aspect), w = h * camera.aspect
            for q in camera.spots {
                let f = CGRect(x: s.width / 2 + (q.box.minX - 0.5) * w, y: s.height / 2 + (q.box.minY - 0.5) * h, width: q.box.width * w, height: q.box.height * h), l = min(16, f.width / 3, f.height / 3)
                var p = Path()
                for (a, d, dx, dy) in [(f.minX, f.minY, 1.0, 1.0), (f.maxX, f.minY, -1, 1), (f.maxX, f.maxY, -1, -1), (f.minX, f.maxY, 1, -1)] { p.move(to: .init(x: a + dx * l, y: d)); p.addLine(to: .init(x: a, y: d)); p.addLine(to: .init(x: a, y: d + dy * l)) }
                g.stroke(p, with: .color(.glow.opacity(q.label.isEmpty ? 0.55 : 1)), lineWidth: 1.8)
                if !q.label.isEmpty { g.draw(Text(q.label).font(.system(size: 15, weight: .medium)).foregroundColor(.white), at: .init(x: max(10, f.minX + 4), y: max(s.height * 0.14, f.minY - 11)), anchor: .leading) }
            }
        }
        if let rec {
            let n = Int(date.timeIntervalSince(rec))
            g.fill(Path(ellipseIn: CGRect(x: c.x - 36, y: c.y + r + 22, width: 12, height: 12)), with: .color(.hot))
            g.draw(Text(String(format: "%d:%02d", n / 60, n % 60)).font(.system(size: 18, weight: .medium)).foregroundColor(.white), at: .init(x: c.x - 16, y: c.y + r + 28), anchor: .leading)
        }
    }
}

struct SettingsView: View {
    @EnvironmentObject var j: Jiko
    @ObservedObject var model: ModelFile
    @Environment(\.dismiss) var dismiss
    @State private var fact = ""
    @State private var word: [String: String] = [:]
    @State private var wipe = false

    var body: some View {
        NavigationStack {
            Form {
                Section("შენზე") {
                    TextField("შენი სახელი", text: $j.settings.name)
                    TextField("ქალაქი ამინდისთვის", text: $j.settings.city)
                    TextField("როგორ მოიქცეს, ან რა გინდა რომ შეიცვალოს", text: $j.settings.persona, axis: .vertical).lineLimit(2...6)
                }
                Section { ForEach($j.settings.facts) { $f in TextField("ფაქტი", text: $f.text, axis: .vertical) }.onDelete { j.settings.facts.remove(atOffsets: $0) }
                    HStack { TextField("მაგ. ჩემი არხი მაინკრაფტზეა", text: $fact).onSubmit(add); Button("დამატება", action: add).disabled(fact.isEmpty) }
                } header: { Text("რა იცის შენზე") } footer: { Text("წასაშლელად მარცხნივ გადაუსვი. ეს მხოლოდ შენს ტელეფონში ინახება.") }
                Section { Toggle("Claude-ს ვკითხო", isOn: $j.settings.useClaude)
                    if j.settings.useClaude {
                        Text("1. App Store-იდან დააყენე Claude და შედი შენი ანგარიშით.\n2. აპში Shortcuts შექმენი ახალი shortcut და დაარქვი ზუსტად ასე: \(ClaudeLink.shortcut)\n3. დაამატე „Ask Claude“ და შეკითხვის ადგილას ჩასვი „Shortcut Input“.\n4. დაამატე „Stop and Output“ და ჩასვი Claude-ის პასუხი.").font(.callout).textSelection(.enabled)
                        Button("გახსენი Shortcuts") { if let u = URL(string: "shortcuts://create-shortcut") { UIApplication.shared.open(u) } }
                        Button("შევამოწმოთ") { dismiss(); if j.mode == .idle { j.wake("გამარჯობა, როგორ ხარ") } else { j.handle("გამარჯობა, როგორ ხარ") } }
                    }
                } header: { Text("ჭკვიანი პასუხები") } footer: { Text("უფასოა და გასაღები არ სჭირდება. შენი შეკითხვა Claude-ში იგზავნება და შენს ლიმიტში ითვლება. პასუხისას ეკრანზე წამით Shortcuts გამოჩნდება.") }
                Section { brain } header: { Text("ოფლაინ ტვინი (არასავალდებულო)") } footer: { Text("მუშაობს ინტერნეტის გარეშე და დახურული ეკრანითაც, მაგრამ ქართულად ხშირად ცდება. Claude უკეთესია.") }
                Section("ხმა") {
                    Toggle("პასუხები ხმამაღლა თქვას", isOn: $j.settings.speak)
                    VStack(alignment: .leading) { Text("ხმის სიმაღლე"); Slider(value: $j.settings.pitch, in: 0.75...1.1) { Text("ხმის სიმაღლე") } minimumValueLabel: { Text("დაბალი").font(.caption) } maximumValueLabel: { Text("მაღალი").font(.caption) } }
                    VStack(alignment: .leading) { Text("სისწრაფე"); Slider(value: $j.settings.speed, in: 0.75...1.35) { Text("სისწრაფე") } minimumValueLabel: { Text("ნელი").font(.caption) } maximumValueLabel: { Text("სწრაფი").font(.caption) } }
                    Button("მომასმენინე") { j.tryVoice() }
                }
                Section { Toggle("ეკრანი რომ გამორთულია, მაშინაც მისმინოს", isOn: $j.settings.background)
                    Toggle("ბრძანებამდე ყოველთვის „ჯიქო“ უნდა ვთქვა", isOn: $j.settings.strict)
                    Toggle("ინტერნეტში მოძებნოს", isOn: $j.settings.web)
                    Toggle("ვიდეო ხმით ჩაწეროს", isOn: $j.settings.videoSound)
                } header: { Text("როგორ მუშაობს") } footer: { Text("რასაც ამბობ, ტელეფონშივე მუშავდება და ხმა არსად იგზავნება. სანამ გისმენს, ეკრანზე ნარინჯისფერი წერტილი ჩანს და ბატარეა უფრო სწრაფად იხარჯება. აპი ღია უნდა დარჩეს: თუ ამოშლი, ვეღარ გაგიგონებს.") }
                Section { ForEach(Act.allCases, id: \.self) { a in codes(a) } } header: { Text("საიდუმლო სიტყვები") } footer: { Text("სიტყვის წასაშლელად დააჭირე მას. „ასწავლე“ ერთხელ მოგისმენს და ახალ სიტყვას შეინახავს.") }
                Section { Button("დაივიწყე ყველაფერი ჩემზე", role: .destructive) { wipe = true } }
            }
            .scrollContentBackground(.hidden).background(Color.pane).tint(.deep)
            .navigationTitle("ასწავლე ჯიქოს").toolbar { Button("მზადაა") { dismiss() } }
            .confirmationDialog("სახელი და ყველა ფაქტი წაიშლება.", isPresented: $wipe, titleVisibility: .visible) { Button("წაშლა", role: .destructive) { j.settings.name = ""; j.settings.persona = ""; j.settings.facts = [] } }
        }
        .onDisappear { j.teaching = nil }
    }
    private func add() { let t = fact.trimmingCharacters(in: .whitespaces); if !t.isEmpty { j.settings.facts.append(Fact(text: t)) }; fact = "" }

    @ViewBuilder private var brain: some View {
        let gb = String(format: "%.1f", Double(ModelFile.bytes) / 1e9)
        switch model.state {
        case .none: Button("ჩამოტვირთე (\(gb) გბ)") { model.start() }
        case .loading(let p): ProgressView(value: p) { Text("იტვირთება: \(Int(p * 100))%") }; Button("გაუქმება", role: .cancel) { model.cancel() }
        case .ready: Label("მზადაა", systemImage: "checkmark"); Button("წაშალე და გაათავისუფლე \(gb) გბ", role: .destructive) { model.remove() }
        case .failed(let m): Text(m); Button("თავიდან ცდა") { model.start() }
        }
    }
    private func codes(_ a: Act) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(a.title).font(.headline)
            Flow { ForEach(j.settings.phrases(a), id: \.self) { p in
                Button { if j.settings.phrases(a).count > 1 { j.settings.codes[a.rawValue] = j.settings.phrases(a).filter { $0 != p } } } label: { Text(p + "  ×").padding(.horizontal, 12).frame(minHeight: 40).background(Color.deep.opacity(0.35), in: Capsule()) }.buttonStyle(.plain).accessibilityLabel("წაშალე \(p)") } }
            HStack {
                TextField("ახალი სიტყვა", text: Binding(get: { word[a.rawValue] ?? "" }, set: { word[a.rawValue] = $0 })).onSubmit { put(a) }
                Button("დამატება") { put(a) }.buttonStyle(.bordered)
                Button(j.teaching == a ? "თქვი…" : "ასწავლე") { j.teaching = j.teaching == a ? nil : a }.buttonStyle(.bordered)
            }
        }.padding(.vertical, 6)
    }
    private func put(_ a: Act) { let t = norm(word[a.rawValue] ?? ""); if !t.isEmpty, !j.settings.phrases(a).contains(t) { j.settings.codes[a.rawValue] = j.settings.phrases(a) + [t] }; word[a.rawValue] = "" }
}

struct Flow: Layout {
    private func place(_ w: CGFloat, _ v: Subviews) -> (CGSize, [CGPoint]) {
        var x: CGFloat = 0, y: CGFloat = 0, row: CGFloat = 0, r: [CGPoint] = []
        for s in v { let z = s.sizeThatFits(.unspecified); if x > 0, x + z.width > w { x = 0; y += row + 8; row = 0 }; r.append(.init(x: x, y: y)); x += z.width + 8; row = max(row, z.height) }
        return (.init(width: w, height: y + row), r)
    }
    func sizeThatFits(proposal p: ProposedViewSize, subviews v: Subviews, cache: inout ()) -> CGSize { place(p.width ?? 320, v).0 }
    func placeSubviews(in b: CGRect, proposal p: ProposedViewSize, subviews v: Subviews, cache: inout ()) { for (s, o) in zip(v, place(b.width, v).1) { s.place(at: .init(x: b.minX + o.x, y: b.minY + o.y), proposal: .unspecified) } }
}

@main struct JikoApp: App {
    @StateObject private var j = Jiko()
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup {
            RootView(camera: j.camera).environmentObject(j).preferredColorScheme(.dark).tint(.glow)
                .task { await j.boot() }.onOpenURL { j.open($0) }
        }.onChange(of: phase) { _, p in j.phase(p) }
    }
}
