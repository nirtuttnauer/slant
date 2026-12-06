import SwiftUI

/// The nine loader figures, by the same names as the web's `loaderVariants`,
/// in the same order.
public enum SlantLoaderVariant: String, CaseIterable, Sendable {
    case pixelCube = "pixel-cube"
    case waveGrid = "wave-grid"
    case pixelOrbit = "pixel-orbit"
    case helix
    case stackFlip = "stack-flip"
    case pixelRing = "pixel-ring"
    case stackDrop = "stack-drop"
    case scanGrid = "scan-grid"
    case squashBounce = "squash-bounce"
}

/// One loader, any figure: draws the twin of `variant`, as the web's
/// `<Loader variant>` does. It fills the space it is given (size it with a
/// frame), reads the theme from the environment, and rests in a still frame
/// when Reduce Motion is on. Twin of the web component `Loader.tsx`.
public struct SlantLoader: View {
    public var variant: SlantLoaderVariant

    public init(variant: SlantLoaderVariant) {
        self.variant = variant
    }

    public var body: some View {
        switch variant {
        case .pixelCube: PixelCubeLoader()
        case .waveGrid: WaveGridLoader()
        case .pixelOrbit: PixelOrbitLoader()
        case .helix: HelixLoader()
        case .stackFlip: StackFlipLoader()
        case .pixelRing: PixelRingLoader()
        case .stackDrop: StackDropLoader()
        case .scanGrid: ScanGridLoader()
        case .squashBounce: SquashBounceLoader()
        }
    }
}

/// The variant picker the Lab's Loader piece shows, beside its stage.
private struct SlantLoaderShowcase: View {
    @Environment(\.tutnTheme) private var theme
    @State private var variant = SlantLoaderVariant.pixelCube

    var body: some View {
        VStack(spacing: 12) {
            SlantLoader(variant: variant)
                .frame(height: 220)
                .background(theme.background, in: RoundedRectangle(cornerRadius: theme.radius))
            Picker("Variant", selection: $variant) {
                ForEach(SlantLoaderVariant.allCases, id: \.self) { variant in
                    Text(variant.rawValue).tag(variant)
                }
            }
        }
    }
}

#Preview {
    SlantLoaderShowcase()
        .frame(width: 320)
        .padding()
        .background(TUTNTheme.sage.surface)
}
