import SwiftUI

/// The brand's 9° backslant (the bottom moves right, so the top leans left),
/// as an affine transform for a shape `width` points wide, kept centred.
public func tutnSlant(width: CGFloat) -> CGAffineTransform {
    let shear = tan(9 * Double.pi / 180)
    return CGAffineTransform(a: 1, b: 0, c: shear, d: 1, tx: -width * shear / 2, ty: 0)
}

/// The same backslant for a view of any size, measured when it lays out and
/// kept centred, as Slant's icons lean.
struct TUTNSlantEffect: GeometryEffect {
    func effectValue(size: CGSize) -> ProjectionTransform {
        let shear = tan(9 * Double.pi / 180)
        return ProjectionTransform(CGAffineTransform(a: 1, b: 0, c: shear, d: 1, tx: -size.height * shear / 2, ty: 0))
    }
}

public extension View {
    /// Leans the view back 9° about its centre, like the slanted pixel.
    func tutnSlanted() -> some View { modifier(TUTNSlantEffect()) }
}

/// The slanted pixel, the kit's signature shape: a rounded square leaning back 9°.
public struct SlantedPixel: View {
    @Environment(\.tutnTheme) private var theme
    var size: CGFloat
    var color: Color?

    public init(size: CGFloat = 8, color: Color? = nil) {
        self.size = size
        self.color = color
    }

    public var body: some View {
        RoundedRectangle(cornerRadius: size * 0.26, style: .continuous)
            .fill(color ?? theme.accent)
            .frame(width: size, height: size)
            .transformEffect(tutnSlant(width: size))
    }
}

/// A card on the kit wall: a mono label above the content, on a bordered surface.
public struct TUTNCard<Content: View>: View {
    @Environment(\.tutnTheme) private var theme
    var title: String
    var content: Content

    public init(_ title: String, @ViewBuilder content: () -> Content) {
        self.title = title
        self.content = content()
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(title.uppercased())
                .font(.system(size: 11, weight: .medium, design: .monospaced))
                .tracking(1.3)
                .foregroundStyle(theme.muted)
            content
        }
        .padding(18)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.surface, in: RoundedRectangle(cornerRadius: theme.radius, style: .continuous))
        .overlay(RoundedRectangle(cornerRadius: theme.radius, style: .continuous).strokeBorder(theme.line))
        .foregroundStyle(theme.text)
    }
}

/// Button variants matching `.kit-btn`, `.kit-btn.primary`, and `.kit-btn.ghost`.
public struct TUTNButtonStyle: ButtonStyle {
    public enum Kind: Sendable { case primary, secondary, ghost }
    @Environment(\.tutnTheme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    var kind: Kind

    public init(_ kind: Kind = .secondary) { self.kind = kind }

    public func makeBody(configuration: Configuration) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return configuration.label
            .font(.system(size: 13, weight: .medium))
            .padding(.horizontal, 14)
            .frame(minHeight: 34)
            .foregroundStyle(kind == .primary ? theme.accentText : theme.text)
            .background(shape.fill(kind == .primary ? theme.accent : kind == .secondary ? theme.surfaceRaised : .clear))
            .overlay(shape.strokeBorder(kind == .ghost ? .clear : kind == .primary ? theme.accent : theme.lineStrong))
            .scaleEffect(configuration.isPressed ? 0.97 : 1)
            .opacity(isEnabled ? 1 : 0.6)
            .animation(.easeOut(duration: 0.12), value: configuration.isPressed)
    }
}

public extension ButtonStyle where Self == TUTNButtonStyle {
    static var tutnPrimary: TUTNButtonStyle { TUTNButtonStyle(.primary) }
    static var tutnSecondary: TUTNButtonStyle { TUTNButtonStyle(.secondary) }
    static var tutnGhost: TUTNButtonStyle { TUTNButtonStyle(.ghost) }
}

/// A small label matching `.kit-badge` and its tones.
public struct TUTNBadge: View {
    public enum Tone: Sendable { case neutral, accent, success, warning, danger }
    @Environment(\.tutnTheme) private var theme
    var text: String
    var tone: Tone

    public init(_ text: String, tone: Tone = .neutral) {
        self.text = text
        self.tone = tone
    }

    public var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        HStack(spacing: 6) {
            if tone == .accent { SlantedPixel(size: 7) }
            Text(text)
        }
        .font(.system(size: 12, weight: .medium))
        .padding(.horizontal, 8)
        .padding(.vertical, 2)
        .foregroundStyle(color)
        .background(shape.fill(tone == .accent ? theme.accentSoft : .clear))
        .overlay(shape.strokeBorder(tone == .accent ? .clear : theme.lineStrong))
    }

    private var color: Color {
        switch tone {
        case .neutral: theme.muted
        case .accent: theme.accent
        case .success: theme.success
        case .warning: theme.warning
        case .danger: theme.danger
        }
    }
}
