import Testing

@testable import SwiftLintChecks

struct ClosureParameterLayoutTests {
    @Test
    func `Reports each split signature once at its first parameter`() {
        let source = """
            let combine = {
                left,
                right in
                left + right
            }

            let compare = { (lhs: Int,
                             rhs: Int) -> Bool in
                lhs < rhs
            }
            """
        check(source, at: ["2:5", "7:18"])
        check("{ _,\n value in display(value) }", at: ["1:3"])
        check("{ a,\n b,\n c in a + b + c }", at: ["1:3"])
        check("{ a, /* split\n here */ b in a + b }", at: ["1:3"])
        check("{ outer in\n    map { a,\n b in outer(a, b) }\n}", at: ["2:11"])
    }

    @Test
    func `Ignores line breaks outside the parameter span`() {
        check("let combine: (Int, Int) -> Int = {\n left, right in\n left + right\n}", at: [])
        check("let compare = { (lhs: Int, rhs: Int) -> Bool in lhs < rhs }", at: [])
        check("observe(\n source: currentSelection,\n deliverInitialValue: true\n) { _, value in display(value) }", at: [])
        check("{ [offset,\n scale]\n x, y in (x + y + offset) * scale }", at: [])
        check("{ @MainActor\n (\n x: Int, y: Int\n ) async throws\n -> Int\n in x + y }", at: [])
        check("run {}\nrun { () in }\nmap { $0 + 1 }", at: [])
        check("struct S { func f(x: Int,\n y: Int) {} }\nlet f: (Int,\n Int) -> Int", at: [])
        check("/* { x,\n y in x + y } */", at: [])
    }

    private func check(_ source: String, at locations: [String]) {
        let expected = locations.map {
            "Example.swift:\($0): error: Keep closure parameters on a single line. [closure_parameter_layout]"
        }
        #expect(SwiftLint.diagnostics(source: source, path: "Example.swift") == expected)
    }
}
