import SwiftUI

/// A six-digit verification code. One text field takes the input (so typing,
/// Delete, and pasting a whole code all work) and six boxes show the digits.
public struct VerificationCodeField: View {
    private let length = 6

    @Environment(\.tutnTheme) private var theme
    @State private var code = "482"
    @FocusState private var focused: Bool

    public init() {}

    public var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            VStack(alignment: .leading, spacing: 2) {
                Text("Check your email").font(.system(size: 14, weight: .semibold))
                Text("Enter the six digits we sent you.")
                    .font(.system(size: 13))
                    .foregroundStyle(theme.muted)
            }

            ZStack {
                TextField("", text: $code)
                    .focused($focused)
                    .opacity(0.01)
                    .accessibilityLabel("Verification code")
                    .accessibilityValue(code.isEmpty ? "Empty" : code.map(String.init).joined(separator: " "))
                #if os(iOS)
                    .keyboardType(.numberPad)
                    .textContentType(.oneTimeCode)
                #endif
                HStack(spacing: 6) {
                    ForEach(0..<length, id: \.self) { index in box(index) }
                }
                .contentShape(Rectangle())
                .onTapGesture { focused = true }
                .accessibilityHidden(true)
            }
            .onChange(of: code) {
                let digits = String(code.filter(\.isNumber).prefix(length))
                if digits != code { code = digits }
            }

            HStack {
                if code.count == length {
                    TUTNBadge("Code accepted", tone: .success)
                } else {
                    Text("\(length - code.count) to go")
                        .font(.system(size: 13))
                        .foregroundStyle(theme.muted)
                }
                Spacer()
                Button("Clear") {
                    code = ""
                    focused = true
                }
                .buttonStyle(.tutnGhost)
            }
        }
    }

    private func box(_ index: Int) -> some View {
        let digits = Array(code)
        let current = focused && index == min(code.count, length - 1)
        let shape = RoundedRectangle(cornerRadius: theme.smallRadius, style: .continuous)
        return Text(index < digits.count ? String(digits[index]) : "")
            .font(.system(size: 18, weight: .medium, design: .monospaced))
            .frame(maxWidth: .infinity, minHeight: 44)
            .background(shape.fill(theme.background))
            .overlay(shape.strokeBorder(current ? theme.accent : theme.lineStrong))
    }
}

#Preview {
    TUTNCard("Verification code") { VerificationCodeField() }
        .frame(width: 340)
        .padding()
        .background(TUTNTheme.sage.background)
}
