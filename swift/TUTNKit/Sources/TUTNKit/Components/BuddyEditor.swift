/// A profile card for choosing your pixel buddy: a large preview that hops when
/// the look changes, Randomize, four single-choice groups (colour, expression,
/// accent, accessory) with a ColorPicker and a hex field for a custom colour,
/// the team's buddies (one at work, floating), and Save / Reset. Twin of the
/// web recipe `BuddyEditor.tsx`; `PixelBuddyView` draws the same buddy for the
/// same seed as Slant's `PixelBuddy`.
import SwiftUI

public struct BuddyEditor: View {
    private struct Teammate: Identifiable {
        let seed: String
        let name: String
        let working: Bool
        var id: String { seed }
    }

    /// The preview's squash-and-stretch hop, as the web buddy's.
    private struct Hop {
        var lift = 0.0
        var scaleX = 1.0
        var scaleY = 1.0
    }

    private static let seed = "ada@tutn.io"
    private static let name = "Ada Kim"
    private static let original = Buddy.seeded(seed)
    private static let team = [
        Teammate(seed: "milo@tutn.io", name: "Milo", working: false),
        Teammate(seed: "juno@tutn.io", name: "Juno", working: true),
        Teammate(seed: "tal@tutn.io", name: "Tal", working: false),
    ]
    private let previewSize: CGFloat = 104

    @Environment(\.tutnTheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.layoutDirection) private var layoutDirection
    @State private var draft = BuddyEditor.original
    @State private var saved = BuddyEditor.original
    @State private var hex = Buddy.hex(Buddy.spec(BuddyEditor.seed).fill)
    @State private var status = ""
    @State private var hops = 0

    public init() {}

    private var fill: UInt32 { Buddy.spec(Self.seed, avatar: draft).fill }

    /// The face a colour swatch wears: the faces in turn, down the palette.
    private static func crowdFace(_ id: BuddyColorID) -> BuddyFace {
        let faces = BuddyFace.allCases
        return faces[(BuddyColorID.allCases.firstIndex(of: id) ?? 0) % faces.count]
    }

    /// The palette colour in use, or nil for a custom colour (no swatch is then checked).
    private var swatch: BuddyColorID? {
        if case .palette(let id) = draft.color { return id }
        return nil
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            header
            preview
            VStack(alignment: .leading, spacing: 8) {
                group("Colour", BuddyColorID.allCases, selected: swatch, columns: 5, name: \.name) { id in
                    pick { $0.color = .palette(id) }
                } choice: { id, _ in
                    // Each swatch is the buddy in that colour with a face of its own: a small crowd, as on the web.
                    PixelBuddyView(seed: Self.seed, avatar: with { $0.color = .palette(id); $0.face = Self.crowdFace(id) }, size: 26)
                }
                customColour
            }
            group("Expression", BuddyFace.allCases, selected: draft.face, columns: 4, name: \.name) { face in
                pick { $0.face = face }
            } choice: { face, selected in
                option(face.name, selected: selected) { PixelBuddyView(seed: Self.seed, avatar: with { $0.face = face; $0.accessory = .none }, size: 30) }
            }
            group("Accent", BuddyAccent.allCases, selected: draft.accent, columns: 5, name: \.name) { accent in
                pick { $0.accent = accent }
            } choice: { accent, selected in
                option(accent.name, selected: selected) { PixelBuddyView(seed: Self.seed, avatar: with { $0.accent = accent; $0.accessory = .none }, size: 30) }
            }
            group("Accessory", BuddyAccessory.allCases, selected: draft.accessory, columns: 5, name: \.name) { accessory in
                pick { $0.accessory = accessory }
            } choice: { accessory, selected in
                option(accessory.name, selected: selected) { PixelBuddyView(seed: Self.seed, avatar: with { $0.accessory = accessory }, size: 30) }
            }
            WorkspaceRule()
            teamRow
            footer
        }
        .foregroundStyle(theme.text)
    }

    // MARK: - Parts

    /// The profile line: the chosen buddy, small, beside the name.
    private var header: some View {
        HStack(spacing: 10) {
            PixelBuddyView(seed: Self.seed, avatar: draft, size: 30)
            VStack(alignment: .leading, spacing: 1) {
                Text(Self.name).font(.system(size: 14, weight: .semibold))
                Text(Self.seed).font(.system(size: 12, design: .monospaced)).foregroundStyle(theme.muted)
            }
            Spacer(minLength: 8)
            if draft != saved { TUTNBadge("Unsaved", tone: .accent) }
        }
    }

    /// The large preview on its own ground, with Randomize under it.
    private var preview: some View {
        let shape = RoundedRectangle(cornerRadius: theme.radius, style: .continuous)
        return VStack(spacing: 10) {
            ZStack(alignment: .bottom) {
                Ellipse().fill(theme.lineStrong.opacity(0.7))
                    .frame(width: previewSize * 0.62, height: 9)
                    .offset(y: 6)
                PixelBuddyView(seed: Self.seed, avatar: draft, size: previewSize, label: "\(Self.name)'s buddy")
                    .keyframeAnimator(initialValue: Hop(), trigger: hops) { content, hop in
                        content
                            .scaleEffect(x: hop.scaleX, y: hop.scaleY, anchor: UnitPoint(x: 0.5, y: 0.85))
                            .offset(y: hop.lift)
                    } keyframes: { _ in
                        // 0.6s: squash, leap, land, settle (the web's 18%, 48%, 78% keys).
                        KeyframeTrack(\.lift) {
                            CubicKeyframe(2.7, duration: 0.108)
                            CubicKeyframe(-16, duration: 0.18)
                            CubicKeyframe(0, duration: 0.18)
                            CubicKeyframe(0, duration: 0.132)
                        }
                        KeyframeTrack(\.scaleX) {
                            CubicKeyframe(1.12, duration: 0.108)
                            CubicKeyframe(0.94, duration: 0.18)
                            CubicKeyframe(1.06, duration: 0.18)
                            CubicKeyframe(1, duration: 0.132)
                        }
                        KeyframeTrack(\.scaleY) {
                            CubicKeyframe(0.86, duration: 0.108)
                            CubicKeyframe(1.08, duration: 0.18)
                            CubicKeyframe(0.94, duration: 0.18)
                            CubicKeyframe(1, duration: 0.132)
                        }
                    }
            }
            .padding(.top, 8)
            Text(Self.name).font(.system(size: 13, weight: .medium))
            Button(action: randomize) { Label { Text("Randomize") } icon: { SlantIcon.refresh } }
                .buttonStyle(WorkspaceButtonStyle(.quiet, height: 28, size: 12))
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 14)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
    }

    /// The custom colour: the system colour well and a hex field that keeps an
    /// incomplete draft and commits only a whole `#RRGGBB`.
    private var customColour: some View {
        let valid = Buddy.parseHex(hex) != nil
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let well = Binding<CGColor>(
            get: { Buddy.cgColor(fill) },
            set: { color in
                guard let rgb = Buddy.rgb(color) else { return }
                pick(hop: false) { $0.color = .custom(rgb) }
                hex = Buddy.hex(rgb)
            })
        return HStack(spacing: 8) {
            ColorPicker("Custom colour", selection: well, supportsOpacity: false)
                .labelsHidden()
            TextField("Hex colour", text: $hex)
                .textFieldStyle(.plain)
                .font(.system(size: 13, design: .monospaced))
                .autocorrectionDisabled()
                .padding(.horizontal, 10)
                .frame(width: 112, height: 30)
                .background(theme.background, in: shape)
                .overlay(shape.strokeBorder(valid ? theme.lineStrong : theme.danger))
                .onChange(of: hex) { _, text in
                    // A palette pick or Randomize writes its own fill here; only a new colour commits.
                    if let rgb = Buddy.parseHex(text), rgb != fill { pick(hop: false) { $0.color = .custom(rgb) } }
                }
            if swatch == nil { TUTNBadge("Custom", tone: .accent) }
            Spacer(minLength: 0)
        }
    }

    /// Your saved buddy among the team's; the one at work floats.
    private var teamRow: some View {
        VStack(alignment: .leading, spacing: 8) {
            label("Team")
            HStack(alignment: .top, spacing: 16) {
                member(seed: Self.seed, avatar: saved, name: "You", working: false)
                ForEach(Self.team) { member(seed: $0.seed, avatar: nil, name: $0.name, working: $0.working) }
            }
        }
    }

    private func member(seed: String, avatar: AvatarCustomization?, name: String, working: Bool) -> some View {
        VStack(spacing: 5) {
            PixelBuddyView(seed: seed, avatar: avatar, size: 32, motion: working ? .working : .rest)
            Text(name).font(.system(size: 12))
            if working {
                Text("working").font(.system(size: 10, design: .monospaced)).foregroundStyle(theme.muted)
            }
        }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(working ? "\(name), working" : name)
    }

    private var footer: some View {
        HStack(spacing: 8) {
            Text(status)
                .font(.system(size: 12))
                .foregroundStyle(theme.muted)
                .frame(maxWidth: .infinity, alignment: .leading)
                .accessibilityHidden(status.isEmpty)
            Button(action: reset) { Label { Text("Reset") } icon: { SlantIcon.undo } }
                .buttonStyle(.tutnGhost)
                .disabled(draft == Self.original)
            Button(action: save) { Label { Text("Save") } icon: { SlantIcon.check } }
                .buttonStyle(.tutnPrimary)
                .disabled(draft == saved)
        }
    }

    // MARK: - Choice groups

    /// One single-choice group: a mono heading, a grid of choices, and the arrow
    /// keys (swapped under right-to-left), Home and End, with the choice following them.
    private func group<Option: Hashable, Choice: View>(
        _ title: String, _ options: [Option], selected: Option?, columns: Int, name: @escaping (Option) -> String,
        pick: @escaping (Option) -> Void, @ViewBuilder choice: @escaping (Option, Bool) -> Choice
    ) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            label(title)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 6), count: columns), spacing: 6) {
                ForEach(options, id: \.self) { option in
                    let isSelected = option == selected
                    Button { pick(option) } label: { choice(option, isSelected).modifier(ChoiceChrome(selected: isSelected)) }
                        .buttonStyle(.plain)
                        .accessibilityLabel(name(option))
                        .accessibilityAddTraits(isSelected ? .isSelected : [])
                }
            }
            .focusable()
            .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow, .home, .end]) { press in
                rove(press, options, selected, pick)
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel(title)
        }
    }

    private func rove<Option: Equatable>(_ press: KeyPress, _ options: [Option], _ selected: Option?, _ pick: (Option) -> Void) -> KeyPress.Result {
        let count = options.count
        let current = selected.flatMap { options.firstIndex(of: $0) }
        let next: Int
        switch press.key {
        case .home: next = 0
        case .end: next = count - 1
        default:
            let back = press.key == .leftArrow || press.key == .upArrow
            let mirrored = layoutDirection == .rightToLeft && (press.key == .leftArrow || press.key == .rightArrow)
            let step = back != mirrored ? -1 : 1
            next = current.map { ($0 + step + count) % count } ?? 0
        }
        pick(options[next])
        return .handled
    }

    private func option<Art: View>(_ name: String, selected: Bool, @ViewBuilder art: () -> Art) -> some View {
        VStack(spacing: 4) {
            art()
            Text(name)
                .font(.system(size: 10))
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .foregroundStyle(selected ? theme.text : theme.muted)
        }
    }

    private func label(_ text: String) -> some View {
        Text(text.uppercased())
            .font(.system(size: 11, weight: .medium, design: .monospaced))
            .tracking(1.3)
            .foregroundStyle(theme.muted)
            .accessibilityHidden(true)
    }

    // MARK: - Changes

    /// The draft with one change, for a choice's own small buddy.
    private func with(_ change: (inout AvatarCustomization) -> Void) -> AvatarCustomization {
        var next = draft
        change(&next)
        return next
    }

    /// Applies a change. A palette pick replaces the hex draft; a discrete pick hops.
    private func pick(hop: Bool = true, _ change: (inout AvatarCustomization) -> Void) {
        draft = with(change)
        status = ""
        if case .palette = draft.color { hex = Buddy.hex(fill) }
        if hop && !reduceMotion { hops += 1 }
    }

    private func randomize() {
        pick { $0 = Buddy.random() }
        hex = Buddy.hex(fill)
    }

    private func reset() {
        pick { $0 = Self.original }
        announce("Back to the original buddy.")
    }

    private func save() {
        saved = draft
        announce("Saved.")
    }

    private func announce(_ text: String) {
        status = text
        AccessibilityNotification.Announcement(text).post()
    }
}

/// A choice's chrome: an accent ring and tint when it is the selected one.
private struct ChoiceChrome: ViewModifier {
    @Environment(\.tutnTheme) private var theme
    @State private var hovering = false
    var selected: Bool

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        content
            .padding(5)
            .frame(maxWidth: .infinity)
            .background(shape.fill(selected ? theme.accentSoft : hovering ? theme.surfaceRaised : .clear))
            .overlay(shape.strokeBorder(selected ? theme.accent : .clear, lineWidth: 1.5))
            .contentShape(shape)
            .onHover { hovering = $0 }
    }
}

#Preview {
    TUTNCard("Buddy editor") { BuddyEditor() }
        .padding()
        .frame(width: 360)
        .background(TUTNTheme.sage.background)
}
