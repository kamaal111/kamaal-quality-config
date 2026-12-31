import Testing

@testable import SwiftLintChecks

struct NoDefaultArgumentsTests {
    @Test
    func `Checks no_default_arguments diagnostic locations`() {
        check("func load(limit: Int = 10, page: Int = 1) {}", at: ["1:22", "1:38"])
        check("enum Route { case page(size: Int = 20) }", at: ["1:34"])
        check("struct S { init(a: Int = 1) {} }", at: ["1:24"])
        check("struct S { func load(a: Int = 1) {} }", at: ["1:29"])
        check("struct S { subscript(a: Int = 1) -> Int { a } }", at: ["1:29"])
        check("struct S { let a = 1 }\nfunc load(limit: Int) {}", at: [])
    }

    private func check(_ source: String, at locations: [String]) {
        let expected = locations.map {
            "Example.swift:\($0): error: Remove the default argument. [no_default_arguments]"
        }
        let diagnostics = SwiftLint.diagnostics(source: source, path: "Example.swift")
        #expect(diagnostics.filter { $0.hasSuffix("[no_default_arguments]") } == expected)
    }
}
