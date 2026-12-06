import { wallPieces } from '../../recipes/kit'
import { loaders } from '../../recipes/loaders'
import type { DocPage } from '../types'

const twins = [
  ...wallPieces.map(piece => ({ web: piece.title, swift: piece.code?.swiftName })),
  ...loaders.map(figure => ({ web: figure.title, swift: figure.code?.swiftName })),
].filter(twin => twin.swift)

// SwiftUI: TUTNKit, the same tokens and pieces for iOS and macOS.
const page: DocPage = {
  usage: `// Package.swift — add TUTNKit as a local package (iOS 17, macOS 14).
.package(path: "slant/swift/TUTNKit")

import SwiftUI
import TUTNKit

struct ContentView: View {
    var body: some View {
        VStack(spacing: 16) {
            ButtonsAndBadges()
            PixelCubeLoader()
        }
        .tutnTheme(.moon)   // .sage, .moon, .ember or .paper
    }
}`,
  usageFile: 'ContentView.swift',
  notes: <>
    <p>TUTNKit mirrors Slant's tokens in <code>TUTNTheme</code> (the same hex values for each theme) and provides <code>TUTNCard</code>, <code>TUTNButtonStyle</code>, <code>TUTNBadge</code> and <code>SlantedPixel</code> as building blocks. Every piece on the Lab wall has a SwiftUI twin; the Lab's code toggle shows both sources side by side.</p>
    <p>Add it in Xcode with File › Add Package Dependencies › Add Local and pick <code>slant/swift/TUTNKit</code>. <code>npm run check:swift</code> type-checks the package for macOS and the iOS simulator.</p>
    <table className="docs-twins">
      <thead><tr><th>Web piece</th><th>SwiftUI view</th></tr></thead>
      <tbody>{twins.map(twin => <tr key={twin.swift}><td>{twin.web}</td><td><code>{twin.swift}</code></td></tr>)}</tbody>
    </table>
  </>,
}

export default page
