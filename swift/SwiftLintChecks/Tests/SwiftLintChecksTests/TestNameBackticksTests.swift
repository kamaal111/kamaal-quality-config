import Testing

@testable import SwiftLintChecks

struct TestNameBackticksTests {
    @Test
    func `Checks test_name_backticks diagnostic locations`() {
        check("@Test func loads() {}", at: ["1:12"])
        check("@Testing.Test(\"Loads\")\nfunc loads() {}", at: ["2:6"])
        check("@Test func `loads`() {}\nfunc helper() {}\n@SomeTest func other() {}", at: [])
    }

    private func check(_ source: String, at locations: [String]) {
        let expected = locations.map {
            "Example.swift:\($0): error: Enclose Swift Testing function names in backticks. [test_name_backticks]"
        }
        let diagnostics = SwiftLint.diagnostics(source: source, path: "Example.swift")
        #expect(diagnostics.filter { $0.hasSuffix("[test_name_backticks]") } == expected)
    }
}
