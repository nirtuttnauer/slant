import SwiftUI

/// A draft and its render, one over the other, with a seam between them: a
/// hillside of slanted pixels in pencil greys on the leading side and in the
/// theme's chart colours past the seam. Drag the seam or press anywhere on the
/// picture to move it there; with the keyboard the arrows move it a step the
/// way they point, Page Up and Page Down ten, Home and End to either edge;
/// VoiceOver adjusts it ten at a time. Reset puts it back in the middle.
/// Twin of the web recipe `BeforeAfter.tsx`, built on Slant's `Compare`; the
/// scene is drawn from the same numbers.
public struct BeforeAfter: View {
    private static let middle = 50.0

    @Environment(\.tutnTheme) private var theme
    @Environment(\.layoutDirection) private var layoutDirection
    /// How much of the frame shows the draft, 0–100, from the leading edge.
    @State private var value = BeforeAfter.middle
    /// The value a press on the grip started from, and where along the frame it landed.
    @State private var grab: (value: Double, at: Double)?

    public init() {}

    private var rtl: Bool { layoutDirection == .rightToLeft }
    private var shown: Int { Int(value.rounded()) }

    public var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            frame
            HStack(spacing: 8) {
                Text(verbatim: "Draft \(shown)% · Render \(100 - shown)%")
                    .font(.system(size: 12, design: .monospaced))
                    .foregroundStyle(theme.muted)
                Spacer(minLength: 8)
                Button(action: reset) { Label { Text("Reset") } icon: { SlantIcon.undo } }
                    .buttonStyle(.tutnGhost)
                    .disabled(value == Self.middle)
            }
        }
    }

    // MARK: - The frame

    /// Both looks in one frame. Inside it the layout runs left to right, so the
    /// picture never mirrors; under right-to-left the draft and the seam's
    /// arithmetic flip instead, keeping the draft on the leading side.
    private var frame: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        return GeometryReader { proxy in
            let size = proxy.size
            let seam = size.width * (rtl ? 1 - value / 100 : value / 100)
            ZStack(alignment: .topLeading) {
                BeforeAfterCanvas(look: .render, theme: theme)
                    .overlay(alignment: rtl ? .topLeading : .topTrailing) { caption("Render") }
                BeforeAfterCanvas(look: .draft, theme: theme)
                    .overlay(alignment: rtl ? .topTrailing : .topLeading) { caption("Draft") }
                    .mask(alignment: rtl ? .trailing : .leading) {
                        Rectangle().frame(width: size.width * value / 100)
                    }
                Rectangle()
                    .fill(theme.accent)
                    .frame(width: 2, height: size.height)
                    .position(x: seam, y: size.height / 2)
                grip.position(x: seam, y: size.height / 2)
            }
            .frame(width: size.width, height: size.height)
            .contentShape(Rectangle())
            .gesture(DragGesture(minimumDistance: 0)
                .onChanged { drag in move(drag, width: size.width, seam: seam) }
                .onEnded { _ in grab = nil })
        }
        .environment(\.layoutDirection, .leftToRight)
        .aspectRatio(CGFloat(BeforeAfterScene.columns) / CGFloat(BeforeAfterScene.rows), contentMode: .fit)
        .background(theme.surfaceRaised, in: shape)
        .clipShape(shape)
        .overlay(shape.strokeBorder(theme.line))
        .focusable()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .pageUp, .pageDown, .home, .end]) { press in
            key(press.key)
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("Draft and render")
        .accessibilityValue(Text(verbatim: "\(shown)% Draft, \(100 - shown)% Render"))
        .accessibilityAdjustableAction { direction in
            switch direction {
            case .increment: set(value + 10)
            case .decrement: set(value - 10)
            @unknown default: break
            }
        }
    }

    /// The slanted-pixel grip, with two notches across the way it moves.
    private var grip: some View {
        RoundedRectangle(cornerRadius: 28 * 0.26, style: .continuous)
            .fill(theme.accent)
            .frame(width: 28, height: 28)
            .overlay {
                HStack(spacing: 4) {
                    Rectangle().frame(width: 2, height: 11)
                    Rectangle().frame(width: 2, height: 11)
                }
                .foregroundStyle(theme.accentText)
            }
            .shadow(color: theme.shadow.opacity(theme.shadowOpacity), radius: 6, y: 4)
            .transformEffect(tutnSlant(width: 28))
            .scaleEffect(grab == nil ? 1 : 1.08)
    }

    /// A side's name, in its top corner; the seam covers it as it covers the side.
    private func caption(_ text: String) -> some View {
        Text(text)
            .font(.system(size: 11, weight: .medium, design: .monospaced))
            .foregroundStyle(theme.text)
            .padding(.horizontal, 6)
            .padding(.vertical, 2)
            .background(theme.background.opacity(0.84), in: RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous))
            .padding(8)
    }

    // MARK: - Changes

    /// A press on the grip drags the seam from where it is; anywhere else it jumps there first.
    private func move(_ drag: DragGesture.Value, width: CGFloat, seam: CGFloat) {
        guard width > 0 else { return }
        let share = { (x: CGFloat) in Double(rtl ? 1 - x / width : x / width) * 100 }
        if grab == nil {
            let onGrip = abs(drag.startLocation.x - seam) <= 14
            grab = (value: onGrip ? value : share(drag.startLocation.x), at: share(drag.startLocation.x))
        }
        if let grab { set(grab.value + share(drag.location.x) - grab.at) }
    }

    /// The arrows move the seam the way they point (Left grows the draft under
    /// right-to-left, where it sits on the right); Up and Page Up grow it, as on a slider.
    private func key(_ key: KeyEquivalent) -> KeyPress.Result {
        switch key {
        case .leftArrow: set(value + (rtl ? 1 : -1))
        case .rightArrow: set(value + (rtl ? -1 : 1))
        case .upArrow: set(value + 1)
        case .downArrow: set(value - 1)
        case .pageUp: set(value + 10)
        case .pageDown: set(value - 10)
        case .home: set(0)
        case .end: set(100)
        default: return .ignored
        }
        return .handled
    }

    private func set(_ next: Double) {
        value = (min(100, max(0, next)) * 10).rounded() / 10
    }

    private func reset() {
        guard value != Self.middle else { return }
        value = Self.middle
        AccessibilityNotification.Announcement("Seam back in the middle.").post()
    }
}

/// One look of the scene, filling its frame: a cell is a 24th of the width.
private struct BeforeAfterCanvas: View {
    let look: BeforeAfterScene.Look
    let theme: TUTNTheme

    var body: some View {
        Canvas { context, size in
            BeforeAfterScene.draw(look, theme: theme, size: size, in: &context)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// The web recipe's scene, from the same numbers: 24 slanted pixels across and
/// 14 down. The draft is the muted ink over the surface, denser for nearer
/// things, with an outline; the render takes the chart colours.
enum BeforeAfterScene {
    enum Look { case draft, render }
    enum Kind { case cloud, sun, far, near, crown, trunk, flower }
    struct Cell {
        let x: Int
        let y: Int
        let kind: Kind
    }

    static let columns = 24
    static let rows = 14
    /// Each column's far and near hill tops, in rows from the top; the near hill runs to the bottom.
    static let far = [8, 7, 7, 6, 6, 6, 7, 7, 8, 8, 8, 7, 7, 6, 5, 5, 5, 6, 6, 7, 7, 8, 8, 8]
    static let near = [10, 10, 10, 10, 9, 9, 9, 10, 10, 11, 11, 11, 11, 10, 10, 10, 10, 9, 9, 9, 10, 10, 10, 11]
    static let sun = [18, 3]
    static let clouds = [[3, 2], [4, 2], [5, 2], [6, 2], [4, 1], [5, 1], [10, 4], [11, 4], [12, 4], [11, 3]]
    /// Trees stand on the near hill: a trunk and a crown of four.
    static let trees = [2, 6, 20]
    static let flowers = [[4, 12], [9, 13], [13, 12], [16, 13], [22, 12]]

    /// Every lit pixel, later layers over earlier ones: the hills, the sun (a
    /// diamond of 13), the clouds, the trees, the flowers. The sky is the ground.
    static let cells: [Cell] = {
        var order: [Int] = []
        var byKey: [Int: Cell] = [:]
        func put(_ x: Int, _ y: Int, _ kind: Kind) {
            let key = y * columns + x
            if byKey[key] == nil { order.append(key) }
            byKey[key] = Cell(x: x, y: y, kind: kind)
        }
        for x in 0..<columns {
            for y in far[x]..<near[x] { put(x, y, .far) }
            for y in near[x]..<rows { put(x, y, .near) }
        }
        for y in (sun[1] - 2)...(sun[1] + 2) {
            for x in (sun[0] - 2)...(sun[0] + 2) where abs(x - sun[0]) + abs(y - sun[1]) <= 2 { put(x, y, .sun) }
        }
        for cloud in clouds { put(cloud[0], cloud[1], .cloud) }
        for x in trees {
            let top = near[x]
            put(x, top - 1, .trunk)
            for offset in [[-1, 2], [0, 2], [1, 2], [0, 3]] { put(x + offset[0], top - offset[1], .crown) }
        }
        for flower in flowers { put(flower[0], flower[1], .flower) }
        return order.compactMap { byKey[$0] }
    }()

    /// A colour as the web's `color-mix()` makes it: `top` at `amount` over an opaque `base`.
    struct Paint {
        var base: Color
        var top: Color
        var amount: Double
    }

    /// The paint for a kind of pixel, or for the sky when `kind` is nil.
    static func paint(_ kind: Kind?, _ look: Look, _ theme: TUTNTheme) -> Paint {
        let chart = { (index: Int) in theme.chart.indices.contains(index) ? theme.chart[index] : theme.accent }
        switch look {
        case .draft:
            let ink: Double = switch kind {
            case nil: 0.06
            case .cloud: 0.2
            case .sun: 0.32
            case .far: 0.42
            case .near: 0.58
            case .crown: 0.76
            case .trunk: 0.9
            case .flower: 0.3
            }
            return Paint(base: theme.surface, top: theme.muted, amount: ink)
        case .render:
            switch kind {
            case nil: return Paint(base: theme.surface, top: chart(0), amount: 0.3)
            case .cloud: return Paint(base: theme.surface, top: theme.text, amount: 0.12)
            case .sun: return Paint(base: chart(3), top: chart(3), amount: 1)
            case .far: return Paint(base: theme.surface, top: chart(2), amount: 0.55)
            case .near: return Paint(base: chart(2), top: chart(2), amount: 1)
            case .crown: return Paint(base: .black, top: chart(2), amount: 0.72)
            case .trunk: return Paint(base: .black, top: chart(1), amount: 0.6)
            case .flower: return Paint(base: chart(4), top: chart(4), amount: 1)
            }
        }
    }

    static func draw(_ look: Look, theme: TUTNTheme, size: CGSize, in context: inout GraphicsContext) {
        let fill = { (context: inout GraphicsContext, path: Path, paint: Paint) in
            context.fill(path, with: .color(paint.base))
            if paint.amount < 1 || paint.top != paint.base { context.fill(path, with: .color(paint.top.opacity(paint.amount))) }
        }
        // The frame keeps the scene's aspect ratio; a taller one is covered from the centre, as the SVG's `slice`.
        let cell = max(size.width / CGFloat(columns), size.height / CGFloat(rows))
        let origin = CGPoint(x: (size.width - cell * CGFloat(columns)) / 2, y: (size.height - cell * CGFloat(rows)) / 2)
        fill(&context, Path(CGRect(origin: .zero, size: size)), paint(nil, look, theme))
        let side = cell * 0.84
        let shear = tan(9 * Double.pi / 180)
        let pixel = Path(roundedRect: CGRect(x: -side / 2, y: -side / 2, width: side, height: side), cornerRadius: cell * 0.2, style: .continuous)
        for item in cells {
            let centre = CGPoint(x: origin.x + (CGFloat(item.x) + 0.5) * cell, y: origin.y + (CGFloat(item.y) + 0.5) * cell)
            let path = pixel.applying(CGAffineTransform(a: 1, b: 0, c: shear, d: 1, tx: centre.x, ty: centre.y))
            fill(&context, path, paint(item.kind, look, theme))
            if look == .draft { context.stroke(path, with: .color(theme.muted), lineWidth: cell * 0.04) }
        }
    }
}

#Preview {
    TUTNCard("Before / after") { BeforeAfter() }
        .padding()
        .frame(width: 380)
        .background(TUTNTheme.sage.background)
}
