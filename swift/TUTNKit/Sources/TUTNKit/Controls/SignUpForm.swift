import SwiftUI

/// A sign-up form: name, email and a password you can reveal, a plan, product
/// updates and the terms. Create account checks every field: each one that
/// fails shows its error, focus moves to the first, and the status line counts
/// them. Once a submit has been tried, the errors follow your edits.
public struct SignUpForm: View {
    private enum Input: Hashable, CaseIterable { case name, email, password, terms }

    private struct Plan: Identifiable {
        let id: String
        let name: String
        let price: String
        let note: String
    }

    private static let plans = [
        Plan(id: "solo", name: "Solo", price: "Free", note: "One workspace, local checkpoints"),
        Plan(id: "studio", name: "Studio", price: "$12", note: "Unlimited workspaces, shared memory"),
    ]

    @Environment(\.tutnTheme) private var theme
    @FocusState private var focus: Input?
    @State private var name = ""
    @State private var email = ""
    @State private var password = ""
    @State private var showPassword = false
    @State private var plan = "solo"
    @State private var updates = false
    @State private var terms = false
    @State private var checked = false
    @State private var created: String?

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            if let created {
                summary(created)
            } else {
                fields
            }
            VStack(alignment: .leading, spacing: 8) {
                if created == nil {
                    Button(action: submit) { Text("Create account").frame(maxWidth: .infinity) }
                        .buttonStyle(.tutnPrimary)
                } else {
                    Button("Start over", action: startOver).buttonStyle(.tutnSecondary)
                }
                if !status.isEmpty {
                    Text(status)
                        .font(.system(size: 12))
                        .foregroundStyle(theme.muted)
                        .accessibilityAddTraits(.updatesFrequently)
                }
            }
        }
    }

    @ViewBuilder private var fields: some View {
        let errors = self.errors
        field("Name", error: errors[.name]) {
            TextField("", text: $name)
                .textFieldStyle(.plain)
                .font(.system(size: 14))
                .focused($focus, equals: .name)
                .accessibilityLabel("Name")
                .accessibilityHint(errors[.name] ?? "")
                .modifier(FieldChrome(focused: focus == .name, invalid: errors[.name] != nil))
        }
        field("Email", description: "We send a link to confirm it.", error: errors[.email]) {
            TextField("", text: $email)
                .textFieldStyle(.plain)
                .font(.system(size: 14))
                .autocorrectionDisabled()
            #if os(iOS)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
            #endif
                .focused($focus, equals: .email)
                .accessibilityLabel("Email")
                .accessibilityHint(hint(errors[.email], "We send a link to confirm it."))
                .modifier(FieldChrome(focused: focus == .email, invalid: errors[.email] != nil))
        }
        field("Password", description: "At least 8 characters.", error: errors[.password]) {
            HStack(spacing: 4) {
                Group {
                    if showPassword {
                        TextField("", text: $password).autocorrectionDisabled()
                    } else {
                        SecureField("", text: $password)
                    }
                }
                .textFieldStyle(.plain)
                .font(.system(size: 14))
                .focused($focus, equals: .password)
                .accessibilityLabel("Password")
                .accessibilityHint(hint(errors[.password], "At least 8 characters."))
                Button { showPassword.toggle() } label: {
                    (showPassword ? SlantIcon.eyeOff : SlantIcon.eye)
                        .font(.system(size: 13, weight: .medium))
                        .foregroundStyle(showPassword ? theme.text : theme.muted)
                        .frame(width: 26, height: 26)
                        .background(showPassword ? theme.surfaceRaised : .clear, in: RoundedRectangle(cornerRadius: max(theme.smallRadius - 2, 2), style: .continuous))
                        .contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .help("Show password")
                .accessibilityLabel("Show password")
                .accessibilityAddTraits(.isToggle)
                .accessibilityValue(showPassword ? "on" : "off")
            }
            .modifier(FieldChrome(focused: focus == .password, invalid: errors[.password] != nil, trailing: 4))
        }
        VStack(alignment: .leading, spacing: 6) {
            Text("Plan").font(.system(size: 13, weight: .medium))
            VStack(spacing: 6) {
                ForEach(Self.plans) { option($0) }
            }
            .focusable()
            .onKeyPress(keys: [.upArrow, .downArrow, .leftArrow, .rightArrow]) { press in
                let index = Self.plans.firstIndex { $0.id == plan } ?? 0
                let step = press.key == .upArrow || press.key == .leftArrow ? -1 : 1
                plan = Self.plans[(index + step + Self.plans.count) % Self.plans.count].id
                return .handled
            }
            .accessibilityElement(children: .contain)
            .accessibilityLabel("Plan")
        }
        Toggle("Send me product updates", isOn: $updates)
            .toggleStyle(PixelCheckboxStyle())
        VStack(alignment: .leading, spacing: 6) {
            Toggle("I agree to the terms", isOn: $terms)
                .toggleStyle(PixelCheckboxStyle(invalid: errors[.terms] != nil))
            .focused($focus, equals: .terms)
            .accessibilityHint(errors[.terms] ?? "")
            if let error = errors[.terms] { ErrorLine(text: error) }
        }
    }

    /// What VoiceOver reads after a field's name: its error first, then its description.
    private func hint(_ error: String?, _ description: String) -> String {
        error.map { "\($0) \(description)" } ?? description
    }

    /// A label over its control, then the description and, while it fails, the
    /// error. Both are hidden from VoiceOver, which reads them as the control's hint.
    private func field(_ label: String, description: String? = nil, error: String?, @ViewBuilder control: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack(spacing: 3) {
                Text(label)
                Text("*").foregroundStyle(theme.danger).accessibilityHidden(true)
            }
            .font(.system(size: 13, weight: .medium))
            .accessibilityHidden(true)
            control()
            if let description {
                Text(description).font(.system(size: 12)).foregroundStyle(theme.muted).accessibilityHidden(true)
            }
            if let error { ErrorLine(text: error).accessibilityHidden(true) }
        }
    }

    private func option(_ item: Plan) -> some View {
        let selected = item.id == plan
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let mark = RoundedRectangle(cornerRadius: 3, style: .continuous)
        return Button {
            withAnimation(.easeOut(duration: 0.2)) { plan = item.id }
        } label: {
            HStack(spacing: 12) {
                mark.fill(selected ? theme.accent : .clear)
                    .overlay(mark.strokeBorder(selected ? theme.accent : theme.lineStrong, lineWidth: 1.5))
                    .frame(width: 12, height: 12)
                    .transformEffect(tutnSlant(width: 12))
                VStack(alignment: .leading, spacing: 1) {
                    Text(item.name).font(.system(size: 13, weight: .semibold))
                    Text(item.note).font(.system(size: 12)).foregroundStyle(theme.muted)
                }
                Spacer(minLength: 8)
                HStack(alignment: .firstTextBaseline, spacing: 1) {
                    Text(item.price).font(.system(size: 15, weight: .semibold, design: .monospaced))
                    if item.price != "Free" {
                        Text("/mo").font(.system(size: 11)).foregroundStyle(theme.muted)
                    }
                }
            }
            .padding(12)
            .contentShape(shape)
            .background(shape.fill(selected ? theme.accentSoft : .clear))
            .overlay(shape.strokeBorder(selected ? theme.accent : theme.line))
        }
        .buttonStyle(.plain)
        .foregroundStyle(theme.text)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    private func summary(_ address: String) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        let first = name.split(separator: " ").first.map(String.init) ?? name
        let chosen = Self.plans.first { $0.id == plan } ?? Self.plans[0]
        return HStack(alignment: .top, spacing: 12) {
            SlantedPixel(size: 10, color: theme.success).padding(.top, 4)
            VStack(alignment: .leading, spacing: 3) {
                Text("Welcome, \(first)").font(.system(size: 15, weight: .semibold))
                Text(address).font(.system(size: 12, design: .monospaced)).foregroundStyle(theme.muted)
                Text("\(chosen.name) plan · \(updates ? "product updates on" : "no product updates")")
                    .font(.system(size: 12)).foregroundStyle(theme.muted)
            }
        }
        .padding(14)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(theme.background, in: shape)
        .overlay(shape.strokeBorder(theme.line))
    }

    /// What fails, by control. Empty until the first submit, so a fresh form
    /// shows no errors; after that it follows every edit.
    private var errors: [Input: String] {
        guard checked else { return [:] }
        var found: [Input: String] = [:]
        if name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty { found[.name] = "Enter your name." }
        let address = email.trimmingCharacters(in: .whitespaces)
        if address.isEmpty {
            found[.email] = "Enter your email address."
        } else if address.wholeMatch(of: /[^\s@]+@[^\s@]+\.[^\s@]+/) == nil {
            found[.email] = "Enter an email address like ada@example.com."
        }
        if password.isEmpty {
            found[.password] = "Choose a password."
        } else if password.count < 8 {
            found[.password] = "Use at least 8 characters."
        }
        if !terms { found[.terms] = "Agree to the terms to create an account." }
        return found
    }

    private var status: String {
        if let created { return "Account created for \(created)." }
        let count = errors.count
        return count == 0 ? "" : count == 1 ? "1 field needs attention." : "\(count) fields need attention."
    }

    private func submit() {
        checked = true
        let failing = errors
        if let first = Input.allCases.first(where: { failing[$0] != nil }) {
            focus = first
        } else {
            created = email.trimmingCharacters(in: .whitespaces)
            focus = nil
        }
    }

    private func startOver() {
        name = ""
        email = ""
        password = ""
        showPassword = false
        plan = "solo"
        updates = false
        terms = false
        checked = false
        created = nil
        focus = .name
    }
}

/// The hairline text field of `.sl-input`: an accent border while focused, a
/// danger border while invalid.
private struct FieldChrome: ViewModifier {
    @Environment(\.tutnTheme) private var theme
    var focused: Bool
    var invalid: Bool
    var trailing: CGFloat = 12

    func body(content: Content) -> some View {
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        content
            .focusEffectDisabled()
            .padding(.leading, 12)
            .padding(.trailing, trailing)
            .frame(minHeight: 34)
            .background(theme.background, in: shape)
            .overlay(shape.strokeBorder(invalid ? theme.danger : focused ? theme.accent : theme.lineStrong))
    }
}

/// A field's error: a slanted danger pixel and the message.
private struct ErrorLine: View {
    @Environment(\.tutnTheme) private var theme
    var text: String

    var body: some View {
        HStack(alignment: .firstTextBaseline, spacing: 6) {
            SlantedPixel(size: 6, color: theme.danger).alignmentGuide(.firstTextBaseline) { $0[.bottom] }
            Text(text)
        }
        .font(.system(size: 12))
        .foregroundStyle(theme.danger)
    }
}

/// A checkbox whose box is the slanted pixel: filled with the accent and a
/// check when on. VoiceOver gets a standard toggle.
private struct PixelCheckboxStyle: ToggleStyle {
    @Environment(\.tutnTheme) private var theme
    var invalid = false

    func makeBody(configuration: Configuration) -> some View {
        let box = RoundedRectangle(cornerRadius: 3.5, style: .continuous)
        return Button { configuration.isOn.toggle() } label: {
            HStack(spacing: 10) {
                box.fill(configuration.isOn ? theme.accent : theme.background)
                    .overlay(box.strokeBorder(configuration.isOn ? theme.accent : invalid ? theme.danger : theme.lineStrong, lineWidth: 1.5))
                    .overlay {
                        if configuration.isOn {
                            SlantIcon.check.upright.font(.system(size: 9, weight: .heavy)).foregroundStyle(theme.accentText)
                        }
                    }
                    .frame(width: 16, height: 16)
                    .transformEffect(tutnSlant(width: 16))
                configuration.label.font(.system(size: 13))
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .foregroundStyle(theme.text)
        .accessibilityRepresentation {
            Toggle(isOn: configuration.$isOn) { configuration.label }
        }
    }
}

#Preview {
    TUTNCard("Sign-up form") { SignUpForm() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
