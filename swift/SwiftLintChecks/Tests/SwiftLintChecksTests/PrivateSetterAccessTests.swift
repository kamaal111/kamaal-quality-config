import Testing

@testable import SwiftLintChecks

struct PrivateSetterAccessTests {
    @Test(arguments: ["fileprivate", "internal", "package"])
    func `Reports the explicit setter modifier`(access: String) {
        let source = """
            public struct Example {
                public \(access)(set) var value = 1
            }
            """
        let diagnostics = SwiftLint.diagnostics(source: source, path: "Example.swift")
        #expect(
            diagnostics == [
                "Example.swift:2:12: error: Use private(set) for explicit setter access. [private_setter_access]"
            ]
        )
    }

    @Test
    func `Allows private setters and declarations without setter modifiers`() {
        let source = """
            public struct Example {
                public private(set) var restricted = 1
                public var unrestricted = 2
                private var hidden = 3
            }
            """
        let diagnostics = SwiftLint.diagnostics(source: source, path: "Example.swift")
        #expect(diagnostics.isEmpty)
    }
}
