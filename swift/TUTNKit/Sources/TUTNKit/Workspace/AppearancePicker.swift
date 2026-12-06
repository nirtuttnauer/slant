/// Aftur's appearance settings: preview a theme, then use it. The preview starts
/// on the theme the page is showing and is a nested theme scope, so it paints with the previewed theme's own tokens; the
/// density changes the control scale (32 or 40pt) the way a toolkit style's
/// metrics do. Left and Right move between the swatches.
import SwiftUI

public struct AppearancePicker: View {
    private enum Density: String, CaseIterable {
        case standard = "Standard", comfortable = "Comfortable"
        var control: CGFloat { self == .standard ? 32 : 40 }
        var size: CGFloat { self == .standard ? 13 : 15 }
    }

    private struct Applied: Equatable {
        let name: String
        let density: Density
    }

    @Environment(\.tutnTheme) private var theme
    @State private var chosen: String?
    @State private var density = Density.standard
    @State private var applied: Applied?

    public init() {}

    /// Until a swatch is picked, the preview starts on the theme the page is showing.
    private var pending: String { chosen ?? TUTNTheme.all.first { $0.theme == theme }?.name ?? "Sage" }

    private var previewed: TUTNTheme { TUTNTheme.all.first { $0.name == pending }?.theme ?? .sage }

    public var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 8) {
                Text("WORKSPACE THEME").font(.system(size: 11, weight: .medium, design: .monospaced)).tracking(1.3).foregroundStyle(theme.muted)
                    .accessibilityHidden(true)
                HStack(spacing: 8) {
                    ForEach(TUTNTheme.all, id: \.name) { swatch($0.name, $0.theme) }
                }
                .focusable()
                .onKeyPress(keys: [.leftArrow, .rightArrow]) { press in
                    let all = TUTNTheme.all
                    guard let index = all.firstIndex(where: { $0.name == pending }) else { return .ignored }
                    chosen = all[(index + (press.key == .rightArrow ? 1 : all.count - 1)) % all.count].name
                    return .handled
                }
                .accessibilityElement(children: .contain)
                .accessibilityLabel("Workspace theme")
            }
            ThemePreview()
                .tutnTheme(previewed)
                .animation(.easeInOut(duration: 0.3), value: pending)
                .accessibilityElement(children: .contain)
                .accessibilityLabel("\(pending) preview")
            HStack(spacing: 12) {
                Text("Text and density").font(.system(size: 12)).foregroundStyle(theme.muted)
                WorkspaceCombo(label: "Text and density", options: Density.allCases, selection: $density, height: density.control, size: density.size)
                Spacer(minLength: 0)
                Button("Use") { applied = Applied(name: pending, density: density) }
                    .buttonStyle(WorkspaceButtonStyle(.primary, height: density.control, size: density.size))
                    .disabled(applied == Applied(name: pending, density: density))
            }
            HStack(spacing: 6) {
                if let applied {
                    SlantIcon.check.font(.system(size: 11, weight: .semibold))
                    Text("In use: \(applied.name) · \(applied.density.rawValue)")
                } else {
                    Text("Preview a theme, then use it for your workspace.")
                }
            }
            .font(.system(size: 12)).foregroundStyle(theme.muted)
            .accessibilityElement(children: .combine)
        }
        .foregroundStyle(theme.text)
    }

    private func swatch(_ name: String, _ palette: TUTNTheme) -> some View {
        let selected = pending == name
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return Button { chosen = name } label: {
            VStack(spacing: 6) {
                shape.fill(palette.background)
                    .frame(height: 44)
                    .overlay(alignment: .bottomLeading) { SlantedPixel(size: 12, color: palette.accent).padding(8) }
                    .overlay(alignment: .topTrailing) {
                        RoundedRectangle(cornerRadius: 3, style: .continuous).fill(palette.surface)
                            .overlay(RoundedRectangle(cornerRadius: 3, style: .continuous).strokeBorder(palette.line))
                            .frame(width: 18, height: 10).padding(8)
                    }
                    .overlay(shape.strokeBorder(palette.lineStrong))
                    .overlay { if selected { shape.inset(by: -3).stroke(theme.accent, lineWidth: 2) } }
                Text(name).font(.system(size: 12)).foregroundStyle(selected ? theme.text : theme.muted)
            }
            .frame(maxWidth: .infinity)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel(name)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}

/// A sample ticket row, drawn with whichever theme is in the environment.
private struct ThemePreview: View {
    @Environment(\.tutnTheme) private var theme

    var body: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 8) {
                StatusMark(status: .inReview)
                Text("Persist agent checkpoints")
                    .font(.system(size: 13, weight: .medium)).lineLimit(1)
                    .frame(maxWidth: .infinity, alignment: .leading)
                TUTNBadge("In review", tone: .accent).accessibilityHidden(true)
            }
            HStack(spacing: 8) {
                Text("TASK-24").font(.system(size: 12, design: .monospaced)).foregroundStyle(theme.muted)
                Spacer(minLength: 0)
                Button("Copy prompt") {}
                    .buttonStyle(WorkspaceButtonStyle(.primary, height: 28))
                    .focusable(false)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
        }
        .padding(12)
        .frame(maxWidth: .infinity, alignment: .leading)
        .foregroundStyle(theme.text)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.lineStrong))
    }
}

#Preview {
    TUTNCard("Appearance") { AppearancePicker() }
        .padding()
        .frame(width: 340)
        .background(TUTNTheme.sage.background)
}
