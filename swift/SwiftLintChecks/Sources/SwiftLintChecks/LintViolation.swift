import SwiftSyntax

struct LintViolation {
    let position: AbsolutePosition
    let rule: LintRule
}

enum LintRule: String {
    case noDefaultArguments = "no_default_arguments"
    case testNameBackticks = "test_name_backticks"
    case collectionLayout = "collection_layout"
    case memberSpacing = "member_spacing"
    case noAnyView = "no_any_view"
    case oneViewPerFile = "one_view_per_file"
    case multilineChainSpacing = "multiline_chain_spacing"
    case noNestedDoCatch = "no_nested_do_catch"
    case preferSwitchExpression = "prefer_switch_expression"
    case privateSetterAccess = "private_setter_access"
    case singleTryPerDoCatch = "single_try_per_do_catch"
    case viewBodyDeclarations = "view_body_declarations"

    var message: String {
        switch self {
        case .noDefaultArguments:
            "Remove the default argument."
        case .testNameBackticks:
            "Enclose Swift Testing function names in backticks."
        case .collectionLayout:
            "Place each element of a multiline collection on its own line."
        case .noAnyView:
            "Use generics, some View, or @ViewBuilder instead of AnyView."
        case .oneViewPerFile:
            "Move this view into its own file."
        case .memberSpacing:
            "Separate initializers and methods from adjacent members with a blank line."
        case .multilineChainSpacing:
            "Place each chained call on its own line in a multiline expression."
        case .noNestedDoCatch:
            "Avoid nested do/catch statements. Extract error handling into a helper or use sequential do/catch blocks."
        case .preferSwitchExpression:
            "Assign the result of the switch expression once."
        case .privateSetterAccess:
            "Use private(set) for explicit setter access."
        case .singleTryPerDoCatch:
            """
            Keep at most one plain try expression in each do/catch body. \
            Give each throwing operation its own do/catch, or extract it into a helper that handles its error. \
            For a returned value, declare a typed let before do and assign it inside; \
            the catch must exit, rethrow, or assign a fallback before the value is used afterward. \
            Choose error handling for each operation rather than combining calls under one try.
            """
        case .viewBodyDeclarations:
            """
            Move derived values into private computed properties on the enclosing view and keep the view markup in body. \
            Inline simple expressions that depend on a builder closure's parameters.
            """
        }
    }
}
