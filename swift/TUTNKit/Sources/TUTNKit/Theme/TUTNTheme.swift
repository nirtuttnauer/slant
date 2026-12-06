import SwiftUI

/// Design tokens shared by every TUTN component. They mirror the `--sl-*`
/// variables of Slant, the web kit in `packages/slant`: both are generated
/// from `shared/kit-tokens.json`, so a theme looks the same on the web and on
/// Apple platforms. Set one with `.tutnTheme(_:)`.
public struct TUTNTheme: Sendable, Equatable {
    public var background: Color
    public var surface: Color
    public var surfaceRaised: Color
    public var line: Color
    public var lineStrong: Color
    public var text: Color
    public var muted: Color
    public var accent: Color
    public var accentText: Color
    public var success: Color
    public var warning: Color
    public var danger: Color
    /// The chart series colours (`--sl-chart-1` … `--sl-chart-5`), in the
    /// order series take them; never cycled.
    public var chart: [Color]
    public var radius: CGFloat
    public var smallRadius: CGFloat
    /// Sheets and dialogs: `--sl-radius-large`.
    public var largeRadius: CGFloat
    /// The shadow under menus and popovers (`--sl-shadow-md`): its colour and
    /// strength, lighter on Paper.
    public var shadow: Color
    public var shadowOpacity: Double

    public var accentSoft: Color { accent.opacity(0.16) }
    public var successSoft: Color { success.opacity(0.16) }
    public var warningSoft: Color { warning.opacity(0.16) }
    public var dangerSoft: Color { danger.opacity(0.16) }

    // Generated from shared/kit-tokens.json by scripts/build_kit_tokens.mjs; edit the JSON, not these lines.
    // @tokens:start
    public static let sage = TUTNTheme(
        background: Color(hex: 0x11151B), surface: Color(hex: 0x171C23), surfaceRaised: Color(hex: 0x1F252E),
        line: Color(hex: 0x2A313B), lineStrong: Color(hex: 0x3A424E), text: Color(hex: 0xF1F3F5), muted: Color(hex: 0x99A3B1),
        accent: Color(hex: 0xABBBA1), accentText: Color(hex: 0x11151B),
        success: Color(hex: 0x8FD3A8), warning: Color(hex: 0xF1C27D), danger: Color(hex: 0xF0957A),
        chart: [Color(hex: 0x3987E5), Color(hex: 0xD95926), Color(hex: 0x199E70), Color(hex: 0xC98500), Color(hex: 0xD55181)],
        radius: 10, smallRadius: 6, largeRadius: 14,
        shadow: Color(hex: 0x000000), shadowOpacity: 0.5)

    public static let moon = TUTNTheme(
        background: Color(hex: 0x0E1220), surface: Color(hex: 0x151A2B), surfaceRaised: Color(hex: 0x1D2338),
        line: Color(hex: 0x283049), lineStrong: Color(hex: 0x39425F), text: Color(hex: 0xEEF1FF), muted: Color(hex: 0x9AA3C4),
        accent: Color(hex: 0x9DB4FF), accentText: Color(hex: 0x0E1220),
        success: Color(hex: 0x8FD3A8), warning: Color(hex: 0xF1C27D), danger: Color(hex: 0xF0957A),
        chart: [Color(hex: 0x3987E5), Color(hex: 0xD95926), Color(hex: 0x199E70), Color(hex: 0xC98500), Color(hex: 0xD55181)],
        radius: 14, smallRadius: 8, largeRadius: 20,
        shadow: Color(hex: 0x000000), shadowOpacity: 0.5)

    public static let ember = TUTNTheme(
        background: Color(hex: 0x1A1310), surface: Color(hex: 0x221915), surfaceRaised: Color(hex: 0x2C211B),
        line: Color(hex: 0x3A2C24), lineStrong: Color(hex: 0x4D3A2F), text: Color(hex: 0xF7EDE6), muted: Color(hex: 0xBBA596),
        accent: Color(hex: 0xF1B38A), accentText: Color(hex: 0x1A1310),
        success: Color(hex: 0x8FD3A8), warning: Color(hex: 0xF1C27D), danger: Color(hex: 0xF0957A),
        chart: [Color(hex: 0x3987E5), Color(hex: 0xD95926), Color(hex: 0x199E70), Color(hex: 0xC98500), Color(hex: 0xD55181)],
        radius: 4, smallRadius: 2, largeRadius: 6,
        shadow: Color(hex: 0x000000), shadowOpacity: 0.5)

    public static let paper = TUTNTheme(
        background: Color(hex: 0xF4F4EF), surface: Color(hex: 0xFCFCF9), surfaceRaised: Color(hex: 0xEEEEE8),
        line: Color(hex: 0xE2E2DA), lineStrong: Color(hex: 0xCFD0C6), text: Color(hex: 0x1B1F19), muted: Color(hex: 0x5F645B),
        accent: Color(hex: 0x4F6443), accentText: Color(hex: 0xFCFCF9),
        success: Color(hex: 0x287A4C), warning: Color(hex: 0x9C6210), danger: Color(hex: 0xB5482C),
        chart: [Color(hex: 0x2A78D6), Color(hex: 0xEB6834), Color(hex: 0x1BAF7A), Color(hex: 0xEDA100), Color(hex: 0xE87BA4)],
        radius: 12, smallRadius: 7, largeRadius: 16,
        shadow: Color(hex: 0x1B1F19), shadowOpacity: 0.2)

    public static let all: [(name: String, theme: TUTNTheme)] = [("Sage", .sage), ("Moon", .moon), ("Ember", .ember), ("Paper", .paper)]
// @tokens:end
}

public extension Color {
    /// A color from a 24-bit RGB hex value, e.g. `Color(hex: 0xABBBA1)`.
    init(hex: UInt32, opacity: Double = 1) {
        self.init(.sRGB,
                  red: Double((hex >> 16) & 0xFF) / 255,
                  green: Double((hex >> 8) & 0xFF) / 255,
                  blue: Double(hex & 0xFF) / 255,
                  opacity: opacity)
    }
}

private struct TUTNThemeKey: EnvironmentKey {
    static let defaultValue = TUTNTheme.sage
}

public extension EnvironmentValues {
    var tutnTheme: TUTNTheme {
        get { self[TUTNThemeKey.self] }
        set { self[TUTNThemeKey.self] = newValue }
    }
}

public extension View {
    /// Sets the theme for every TUTN component inside this view.
    func tutnTheme(_ theme: TUTNTheme) -> some View {
        environment(\.tutnTheme, theme)
    }
}
