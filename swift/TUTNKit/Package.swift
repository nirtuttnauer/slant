// swift-tools-version: 6.0
import PackageDescription

// TUTNKit: the SwiftUI side of the TUTN UI kit. Every component here has a
// React twin in src/lab/ of the portfolio, and both read the same theme tokens.
let package = Package(
    name: "TUTNKit",
    platforms: [.iOS(.v17), .macOS(.v14)],
    products: [.library(name: "TUTNKit", targets: ["TUTNKit"])],
    targets: [.target(name: "TUTNKit")]
)
