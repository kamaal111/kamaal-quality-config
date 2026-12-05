import Testing

@testable import SwiftLintChecks

struct SwitchAssignmentTests {
    @Test(arguments: [
        "switch kind { case .first: result = 1; default: result = 2 }",
        "switch kind { case .first: self.result = 1; default: self.result = 2 }",
        "switch kind { case .first: self = .first; @unknown default: self = .other }",
        "switch number { case .some(let amount): result = amount + 1; case nil: result = 0 }",
    ])
    func `Reports assignments to the same target in every case`(source: String) {
        let diagnostics = SwiftLint.diagnostics(source: "\n  \(source)", path: "Example.swift")
        #expect(
            diagnostics == [
                "Example.swift:2:3: error: Assign the result of the switch expression once. [prefer_switch_expression]"
            ]
        )
    }

    @Test(arguments: [
        "let result = switch kind { case .first: 1; default: 2 }",
        "switch kind { case .first: result = 1; default: other = 2 }",
        "switch kind { case .first: result = 1; default: result = 2; log() }",
        "switch kind { case .first: result = 1; default: return }",
        "switch kind { case .first: result += 1; default: result += 2 }",
        "switch kind { case .first: values[index()] = 1; default: values[index()] = 2 }",
        "switch kind { case .number(var result): result = 1; default: result = 2 }",
        "switch kind { case .first: result = other = 1; default: result = 2 }",
        "switch kind { case .first: use(result); default: use(other) }",
        "switch kind {\n#if os(macOS)\ncase .first: result = 1\n#endif\ndefault: result = 2\n}",
    ])
    func `Allows switches without a common standalone assignment`(source: String) {
        let diagnostics = SwiftLint.diagnostics(source: source, path: "Example.swift")
        #expect(diagnostics.isEmpty)
    }
}
