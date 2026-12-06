/// Pixel buddies on Apple platforms, the twin of Slant's `PixelBuddy`
/// (packages/slant/src/people/PixelBuddy.tsx) and its data
/// (packages/slant/src/people/buddy.ts): the same FNV-1a seed hash, the same
/// identity palette and the same tables in the same order, so a seed draws the
/// same buddy on the web and here. The body is a 100-unit rounded square
/// leaning back 9° in a 116-unit square, as in the SVG.
import SwiftUI

/// The id of a colour in `Buddy.palette`. Saved customizations store the id.
public enum BuddyColorID: String, CaseIterable, Identifiable, Sendable {
    case pink, sage, teal, green, orange, blue, yellow, lilac, raspberry, night
    public var id: Self { self }
    /// The colour's name, as `messages.buddyColors` writes it.
    public var name: String { rawValue.capitalized }
}

/// The face drawn on the body. `glance` is also the pose of a buddy at work.
public enum BuddyFace: String, CaseIterable, Identifiable, Sendable {
    case idle, happy, sleepy, glance, wink, dots, pixel, surprised
    public var id: Self { self }
    /// The face's name, as `messages.buddyFaces` writes it.
    public var name: String { self == .idle ? "Calm" : rawValue.capitalized }
}

/// A decoration under the face; `none` draws nothing.
public enum BuddyAccent: String, CaseIterable, Identifiable, Sendable {
    case none, blush, shine, freckles, shade
    public var id: Self { self }
    public var name: String { rawValue.capitalized }
}

/// Something the buddy wears; `none` draws nothing.
public enum BuddyAccessory: String, CaseIterable, Identifiable, Sendable {
    case none, glasses, headphones, cap, beanie
    public var id: Self { self }
    public var name: String { rawValue.capitalized }
}

/// One palette colour: the body fill and the ink its face is drawn in (24-bit RGB).
public struct BuddyColor: Identifiable, Equatable, Sendable {
    public let id: BuddyColorID
    public let fill: UInt32
    public let ink: UInt32
}

/// A buddy someone chose: a palette colour or a custom fill, a face, an accent
/// and an accessory.
public struct AvatarCustomization: Equatable, Sendable {
    /// The body colour: a palette entry by id, or any 24-bit RGB fill.
    public enum Paint: Equatable, Sendable {
        case palette(BuddyColorID)
        case custom(UInt32)
    }

    public var color: Paint
    public var face: BuddyFace
    public var accent: BuddyAccent
    public var accessory: BuddyAccessory

    public init(color: Paint, face: BuddyFace, accent: BuddyAccent, accessory: BuddyAccessory = .none) {
        self.color = color
        self.face = face
        self.accent = accent
        self.accessory = accessory
    }
}

/// Everything needed to draw one buddy.
public struct BuddySpec: Equatable, Sendable {
    public var fill: UInt32
    public var ink: UInt32
    public var face: BuddyFace
    public var accent: BuddyAccent
    public var accessory: BuddyAccessory
}

/// The buddy tables and the seed hash, as in `buddy.ts`.
public enum Buddy {
    /// The identity palette, in the order the seed hash indexes it. Fixed brand
    /// colours, not theme tokens, so a buddy looks the same in every theme;
    /// every ink keeps at least 3:1 against its fill.
    public static let palette: [BuddyColor] = [
        BuddyColor(id: .pink, fill: 0xF197AC, ink: 0x11151B),
        BuddyColor(id: .sage, fill: 0xABBBA1, ink: 0x11151B),
        BuddyColor(id: .teal, fill: 0x5CC8B0, ink: 0x11151B),
        BuddyColor(id: .green, fill: 0x6CC070, ink: 0x11151B),
        BuddyColor(id: .orange, fill: 0xF07A45, ink: 0x11151B),
        BuddyColor(id: .blue, fill: 0x7AAEF2, ink: 0x11151B),
        BuddyColor(id: .yellow, fill: 0xF2C14E, ink: 0x11151B),
        BuddyColor(id: .lilac, fill: 0xB9A2F2, ink: 0x11151B),
        BuddyColor(id: .raspberry, fill: 0xC43058, ink: 0xFFF1F4),
        BuddyColor(id: .night, fill: 0x3B3D48, ink: 0xF197AC),
    ]

    /// The two inks a custom fill can take: the darker on light fills, the lighter on dark.
    static let darkInk: UInt32 = 0x11151B
    static let lightInk: UInt32 = 0xFFF1F4

    /// 32-bit FNV-1a over the seed's UTF-16 code units, as JavaScript's `charCodeAt` reads them.
    public static func seedHash(_ seed: String) -> UInt32 {
        var hash: UInt32 = 0x811C_9DC5
        for unit in seed.utf16 {
            hash ^= UInt32(unit)
            hash = hash &* 0x0100_0193
        }
        return hash
    }

    /// The seeded buddy for a seed: colour, face and accent read separate bit
    /// ranges of the hash; a seeded buddy wears no accessory.
    public static func seeded(_ seed: String) -> AvatarCustomization {
        let hash = seedHash(seed)
        let faces = BuddyFace.allCases, accents = BuddyAccent.allCases
        return AvatarCustomization(
            color: .palette(palette[Int(hash % UInt32(palette.count))].id),
            face: faces[Int((hash >> 8) % UInt32(faces.count))],
            accent: accents[Int((hash >> 16) % UInt32(accents.count))],
            accessory: .none)
    }

    /// What to draw: the seeded buddy, or the customization when one is given.
    /// A custom fill takes whichever ink reads better on it.
    public static func spec(_ seed: String, avatar: AvatarCustomization? = nil) -> BuddySpec {
        let chosen = avatar ?? seeded(seed)
        var fill: UInt32, ink: UInt32
        switch chosen.color {
        case .palette(let id):
            let color = palette.first { $0.id == id } ?? palette[0]
            (fill, ink) = (color.fill, color.ink)
        case .custom(let rgb):
            fill = rgb & 0xFF_FFFF
            ink = contrast(fill, darkInk) >= contrast(fill, lightInk) ? darkInk : lightInk
        }
        return BuddySpec(fill: fill, ink: ink, face: chosen.face, accent: chosen.accent, accessory: chosen.accessory)
    }

    /// A random buddy, for a Randomize button.
    public static func random() -> AvatarCustomization {
        AvatarCustomization(
            color: .palette(BuddyColorID.allCases.randomElement() ?? BuddyColorID.pink),
            face: BuddyFace.allCases.randomElement() ?? BuddyFace.idle,
            accent: BuddyAccent.allCases.randomElement() ?? BuddyAccent.none,
            accessory: BuddyAccessory.allCases.randomElement() ?? BuddyAccessory.none)
    }

    /// The relative luminance of a 24-bit RGB colour (WCAG 2).
    public static func luminance(_ rgb: UInt32) -> Double {
        func channel(_ shift: UInt32) -> Double {
            let value = Double((rgb >> shift) & 0xFF) / 255
            return value <= 0.04045 ? value / 12.92 : pow((value + 0.055) / 1.055, 2.4)
        }
        return channel(16) * 0.2126 + channel(8) * 0.7152 + channel(0) * 0.0722
    }

    /// The contrast ratio between two colours, 1 to 21.
    public static func contrast(_ a: UInt32, _ b: UInt32) -> Double {
        let high = max(luminance(a), luminance(b)), low = min(luminance(a), luminance(b))
        return (high + 0.05) / (low + 0.05)
    }

    /// `#RRGGBB`, upper case.
    public static func hex(_ rgb: UInt32) -> String {
        let digits = String(rgb & 0xFF_FFFF, radix: 16, uppercase: true)
        return "#" + String(repeating: "0", count: max(0, 6 - digits.count)) + digits
    }

    /// The colour a `#RRGGBB` string names, or nil for anything else (a draft still being typed).
    public static func parseHex(_ text: String) -> UInt32? {
        guard text.count == 7, text.first == "#" else { return nil }
        let digits = text.dropFirst()
        guard digits.allSatisfy(\.isHexDigit) else { return nil }
        return UInt32(digits, radix: 16)
    }

    /// A colour as a `CGColor` in sRGB, for `ColorPicker`.
    public static func cgColor(_ rgb: UInt32) -> CGColor {
        CGColor(srgbRed: CGFloat((rgb >> 16) & 0xFF) / 255, green: CGFloat((rgb >> 8) & 0xFF) / 255, blue: CGFloat(rgb & 0xFF) / 255, alpha: 1)
    }

    /// A `CGColor` as 24-bit sRGB, or nil when it cannot be converted.
    public static func rgb(_ color: CGColor) -> UInt32? {
        guard let space = CGColorSpace(name: CGColorSpace.sRGB),
              let converted = color.converted(to: space, intent: .defaultIntent, options: nil),
              let parts = converted.components, parts.count >= 3 else { return nil }
        func channel(_ value: CGFloat) -> UInt32 { UInt32((min(max(value, 0), 1) * 255).rounded()) }
        return channel(parts[0]) << 16 | channel(parts[1]) << 8 | channel(parts[2])
    }
}

/// One buddy, drawn for a seed. `working` floats and blinks (the pose of a
/// buddy at work); `rest` stays still. The loop runs only while the buddy is on
/// screen, the app is not in the background, `running` is true and Reduce
/// Motion is off; otherwise it rests whole. Decorative unless it has a label.
public struct PixelBuddyView: View {
    public enum Motion: Sendable { case rest, working }

    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.scenePhase) private var scenePhase
    @State private var onScreen = false
    var seed: String
    var avatar: AvatarCustomization?
    var size: CGFloat
    var motion: Motion
    var label: String?
    var running: Bool

    public init(seed: String, avatar: AvatarCustomization? = nil, size: CGFloat = 40, motion: Motion = .rest, label: String? = nil, running: Bool = true) {
        self.seed = seed
        self.avatar = avatar
        self.size = size
        self.motion = motion
        self.label = label
        self.running = running
    }

    private var animating: Bool {
        motion == .working && running && onScreen && scenePhase != .background && !reduceMotion
    }

    public var body: some View {
        let spec = Buddy.spec(seed, avatar: avatar)
        // A working buddy stands on a ground shadow (`--sl-line-strong`) that shrinks as it floats up.
        let ground = motion == .working ? theme.lineStrong : nil
        Group {
            if animating {
                TimelineView(.animation) { timeline in
                    // Each buddy starts its loops at its own point, so a row of them is out of step.
                    let time = timeline.date.timeIntervalSinceReferenceDate, offset = Self.phase(seed)
                    BuddyCanvas(spec: spec, size: size, rise: Self.float(at: time + offset * 2.4), blink: Self.blink(at: time + offset * 3.2), ground: ground)
                }
            } else {
                BuddyCanvas(spec: spec, size: size, ground: ground)
            }
        }
        .frame(width: size, height: size)
        .onAppear { onScreen = true }
        .onDisappear { onScreen = false }
        .modifier(BuddyAccessibility(label: label))
    }

    /// Where in its loops a buddy starts, 0 to 1, from its seed (the web's `--sl-buddy-phase`).
    static func phase(_ seed: String) -> Double {
        var hash: UInt32 = 7
        for unit in seed.utf16 { hash = hash &* 31 &+ UInt32(unit) }
        return Double(hash % 1000) / 1000
    }

    /// How far up the float is, 0 to 1: it rises and settles every 2.4s, eased at both ends.
    static func float(at time: Double) -> Double {
        let phase = time.truncatingRemainder(dividingBy: 2.4) / 2.4
        return smooth(phase < 0.5 ? phase * 2 : (1 - phase) * 2)
    }

    /// The blink: the eyes close to a tenth of their height at 96% of a 3.2s cycle.
    static func blink(at time: Double) -> Double {
        let phase = time.truncatingRemainder(dividingBy: 3.2) / 3.2
        guard phase > 0.92 else { return 1 }
        return 1 - 0.9 * smooth(phase < 0.96 ? (phase - 0.92) / 0.04 : (1 - phase) / 0.04)
    }

    private static func smooth(_ t: Double) -> Double {
        let x = min(1, max(0, t))
        return x * x * (3 - 2 * x)
    }
}

/// Decorative unless labelled; with a label, one image named by it.
private struct BuddyAccessibility: ViewModifier {
    var label: String?

    func body(content: Content) -> some View {
        if let label {
            content.accessibilityElement(children: .ignore).accessibilityLabel(label).accessibilityAddTraits(.isImage)
        } else {
            content.accessibilityHidden(true)
        }
    }
}

/// The drawing itself. The canvas overhangs the frame by a fifth on each side,
/// so a beanie's pompom and the float are never clipped, as the SVG's
/// `overflow: visible` allows.
private struct BuddyCanvas: View {
    var spec: BuddySpec
    var size: CGFloat
    /// How far up the float is, 0 to 1 (10 units at the top).
    var rise: Double = 0
    var blink: Double = 1
    var ground: Color?

    private static let overhang: CGFloat = 0.2

    var body: some View {
        Canvas { context, _ in
            context.translateBy(x: size * Self.overhang, y: size * Self.overhang)
            context.scaleBy(x: size / 116, y: size / 116)
            if let ground {
                let width = 64 * (1 - 0.3 * rise)
                context.fill(Path(ellipseIn: CGRect(x: 66 - width / 2, y: 108.5, width: width, height: 7)), with: .color(ground.opacity(0.9 - 0.45 * rise)))
            }
            context.translateBy(x: 0, y: 8 - 10 * rise)
            context.concatenate(CGAffineTransform(a: 1, b: 0, c: tan(9 * Double.pi / 180), d: 1, tx: 0, ty: 0))
            BuddyArt.draw(spec, blink: blink, in: &context)
        }
        .frame(width: size * (1 + 2 * Self.overhang), height: size * (1 + 2 * Self.overhang))
        .allowsHitTesting(false)
    }
}

/// The SVG's geometry in body units (0–100), ported path for path.
private enum BuddyArt {
    static func draw(_ spec: BuddySpec, blink: Double, in context: inout GraphicsContext) {
        let ink = Color(hex: spec.ink)
        let body = Path(roundedRect: CGRect(x: 0, y: 0, width: 100, height: 100), cornerRadius: 26, style: .circular)
        context.fill(body, with: .color(Color(hex: spec.fill)))
        accent(spec.accent, ink: ink, body: body, in: &context)
        face(spec.face, ink: ink, blink: blink, in: &context)
        accessory(spec.accessory, ink: ink, in: &context)
    }

    private static func rect(_ x: CGFloat, _ y: CGFloat, _ width: CGFloat, _ height: CGFloat, _ radius: CGFloat) -> Path {
        Path(roundedRect: CGRect(x: x, y: y, width: width, height: height), cornerRadius: radius, style: .circular)
    }

    private static func circle(_ x: CGFloat, _ y: CGFloat, _ radius: CGFloat) -> Path {
        Path(ellipseIn: CGRect(x: x - radius, y: y - radius, width: radius * 2, height: radius * 2))
    }

    /// The SVG's `q` arc: a quadratic curve from `start`, `width` across, peaking `rise` units up.
    private static func arc(_ path: inout Path, from start: CGPoint, width: CGFloat, rise: CGFloat) {
        path.move(to: start)
        path.addQuadCurve(to: CGPoint(x: start.x + width, y: start.y), control: CGPoint(x: start.x + width / 2, y: start.y - rise))
    }

    /// The SVG's half-ellipse arc (`a rx ry 0 0 1`): from the left end over the top to the right end.
    private static func dome(_ path: inout Path, center: CGPoint, rx: CGFloat, ry: CGFloat, move: Bool = true) {
        let k: CGFloat = 0.552_284_7
        let left = CGPoint(x: center.x - rx, y: center.y), top = CGPoint(x: center.x, y: center.y - ry), right = CGPoint(x: center.x + rx, y: center.y)
        if move { path.move(to: left) } else { path.addLine(to: left) }
        path.addCurve(to: top, control1: CGPoint(x: left.x, y: center.y - ry * k), control2: CGPoint(x: center.x - rx * k, y: top.y))
        path.addCurve(to: right, control1: CGPoint(x: center.x + rx * k, y: top.y), control2: CGPoint(x: right.x, y: center.y - ry * k))
    }

    /// The eyes blink as one group, squashed about their own middle.
    private static func eyes(_ path: Path, middle: CGFloat, blink: Double, ink: Color, in context: GraphicsContext) {
        var eyes = context
        eyes.translateBy(x: 0, y: middle)
        eyes.scaleBy(x: 1, y: blink)
        eyes.translateBy(x: 0, y: -middle)
        eyes.fill(path, with: .color(ink))
    }

    private static func face(_ face: BuddyFace, ink: Color, blink: Double, in context: inout GraphicsContext) {
        let line = StrokeStyle(lineWidth: 7, lineCap: .round)
        var stroke = Path()
        switch face {
        case .idle:
            var pair = rect(32, 32, 12, 22, 6)
            pair.addPath(rect(58, 32, 12, 22, 6))
            eyes(pair, middle: 43, blink: blink, ink: ink, in: context)
        case .happy:
            arc(&stroke, from: CGPoint(x: 30, y: 50), width: 16, rise: 12)
            arc(&stroke, from: CGPoint(x: 56, y: 50), width: 16, rise: 12)
            context.stroke(stroke, with: .color(ink), style: line)
        case .sleepy:
            stroke.move(to: CGPoint(x: 31, y: 47)); stroke.addLine(to: CGPoint(x: 45, y: 47))
            stroke.move(to: CGPoint(x: 57, y: 47)); stroke.addLine(to: CGPoint(x: 71, y: 47))
            context.stroke(stroke, with: .color(ink), style: line)
        case .glance:
            var pair = rect(40, 26, 12, 20, 6)
            pair.addPath(rect(64, 26, 12, 20, 6))
            eyes(pair, middle: 36, blink: blink, ink: ink, in: context)
        case .wink:
            eyes(rect(32, 32, 12, 22, 6), middle: 43, blink: blink, ink: ink, in: context)
            arc(&stroke, from: CGPoint(x: 56, y: 47), width: 16, rise: 10)
            context.stroke(stroke, with: .color(ink), style: line)
        case .dots:
            var pair = circle(38, 42, 7)
            pair.addPath(circle(64, 42, 7))
            eyes(pair, middle: 42, blink: blink, ink: ink, in: context)
            arc(&stroke, from: CGPoint(x: 41, y: 63), width: 20, rise: -8)
            context.stroke(stroke, with: .color(ink), style: StrokeStyle(lineWidth: 6, lineCap: .round))
        case .pixel:
            var pair = rect(29, 34, 17, 17, 4)
            pair.addPath(rect(56, 34, 17, 17, 4))
            eyes(pair, middle: 42.5, blink: blink, ink: ink, in: context)
        case .surprised:
            var pair = rect(32, 28, 12, 20, 6)
            pair.addPath(rect(58, 28, 12, 20, 6))
            eyes(pair, middle: 38, blink: blink, ink: ink, in: context)
            context.fill(circle(51, 67, 6), with: .color(ink))
        }
    }

    private static func accent(_ accent: BuddyAccent, ink: Color, body: Path, in context: inout GraphicsContext) {
        switch accent {
        case .none:
            return
        case .blush:
            var cheeks = rect(18, 58, 16, 9, 4.5)
            cheeks.addPath(rect(68, 58, 16, 9, 4.5))
            context.fill(cheeks, with: .color(Color(hex: 0xFF6F91, opacity: 0.5)))
        case .shine:
            context.fill(rect(72, 12, 13, 13, 4), with: .color(Color(hex: 0xFFFFFF, opacity: 0.45)))
        case .freckles:
            var dots = Path()
            for (x, y) in [(29.0, 63.0), (36, 67), (43, 63), (59, 63), (66, 67), (73, 63)] { dots.addPath(circle(x, y, 2.6)) }
            context.fill(dots, with: .color(ink.opacity(0.35)))
        case .shade:
            var shade = context
            shade.clip(to: body)
            shade.fill(Path(CGRect(x: 0, y: 74, width: 100, height: 26)), with: .color(Color(hex: 0x000000, opacity: 0.14)))
        }
    }

    private static func accessory(_ accessory: BuddyAccessory, ink: Color, in context: inout GraphicsContext) {
        switch accessory {
        case .none:
            return
        case .glasses:
            var frames = rect(23, 29, 25, 28, 9)
            frames.addPath(rect(54, 29, 25, 28, 9))
            // The bridge, then the two arms.
            frames.move(to: CGPoint(x: 48, y: 38)); frames.addLine(to: CGPoint(x: 54, y: 38))
            frames.move(to: CGPoint(x: 16, y: 35)); frames.addLine(to: CGPoint(x: 23, y: 35))
            frames.move(to: CGPoint(x: 79, y: 35)); frames.addLine(to: CGPoint(x: 86, y: 35))
            context.stroke(frames, with: .color(ink), style: StrokeStyle(lineWidth: 4))
        case .headphones:
            var band = Path()
            band.move(to: CGPoint(x: 15, y: 44))
            band.addLine(to: CGPoint(x: 15, y: 34))
            dome(&band, center: CGPoint(x: 51, y: 34), rx: 36, ry: 36, move: false)
            band.addLine(to: CGPoint(x: 87, y: 44))
            context.stroke(band, with: .color(ink), style: StrokeStyle(lineWidth: 7, lineCap: .round))
            var cups = Path()
            cups.move(to: CGPoint(x: 15, y: 40)); cups.addLine(to: CGPoint(x: 15, y: 62))
            cups.move(to: CGPoint(x: 87, y: 40)); cups.addLine(to: CGPoint(x: 87, y: 62))
            context.stroke(cups, with: .color(ink), style: StrokeStyle(lineWidth: 12, lineCap: .round))
        case .cap:
            var cap = Path()
            dome(&cap, center: CGPoint(x: 51, y: 22), rx: 33, ry: 25)
            cap.closeSubpath()
            cap.addPath(rect(13, 20, 78, 9, 4))
            context.fill(cap, with: .color(ink))
        case .beanie:
            var beanie = Path()
            dome(&beanie, center: CGPoint(x: 51, y: 17), rx: 31, ry: 24)
            beanie.closeSubpath()
            beanie.addPath(rect(15, 15, 72, 13, 6))
            beanie.addPath(circle(51, -6, 8))
            context.fill(beanie, with: .color(ink))
        }
    }
}

#Preview {
    TUTNCard("Pixel buddies") {
        HStack(spacing: 14) {
            PixelBuddyView(seed: "ada@tutn.io", size: 44)
            PixelBuddyView(seed: "milo@tutn.io", size: 44)
            PixelBuddyView(seed: "juno@tutn.io", size: 44, motion: .working, label: "Juno, working")
            PixelBuddyView(seed: "tal@tutn.io", avatar: AvatarCustomization(color: .custom(0x2B6CB0), face: .happy, accent: .shine, accessory: .beanie), size: 44)
        }
    }
    .padding()
    .frame(width: 340)
    .background(TUTNTheme.sage.background)
}
