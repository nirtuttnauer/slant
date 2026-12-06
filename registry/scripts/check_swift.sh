#!/bin/sh
# Type-checks TUTNKit for macOS and the iOS simulator with full Xcode (the
# Command Line Tools lack the SwiftUI macro plugins). Override with DEVELOPER_DIR.
set -eu
export DEVELOPER_DIR="${DEVELOPER_DIR:-/Applications/Xcode.app/Contents/Developer}"
cd "$(dirname "$0")/../../swift/TUTNKit"
sources=$(find Sources -name '*.swift' | sort)
xcrun swiftc -typecheck -sdk "$(xcrun --show-sdk-path --sdk macosx)" -target arm64-apple-macos14 -swift-version 6 $sources
xcrun swiftc -typecheck -sdk "$(xcrun --show-sdk-path --sdk iphonesimulator)" -target arm64-apple-ios17.0-simulator -swift-version 6 $sources
echo "TUTNKit type-checks for macOS 14 and iOS 17 ($(echo "$sources" | wc -l | tr -d ' ') files)."
