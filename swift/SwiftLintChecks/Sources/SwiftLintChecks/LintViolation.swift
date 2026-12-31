import SwiftSyntax

struct LintViolation {
    let position: AbsolutePosition
    let rule: LintRule
    let message: String
}

enum LintRule: String {
    case noDefaultArguments = "no_default_arguments"
    case testNameBackticks = "test_name_backticks"
    case collectionLayout = "collection_layout"
    case closureParameterLayout = "closure_parameter_layout"
    case memberOrder = "member_order"
    case topLevelDeclaration = "top_level_declaration"
    case memberSpacing = "member_spacing"
    case noAnyView = "no_any_view"
    case oneViewPerFile = "one_view_per_file"
    case multilineChainSpacing = "multiline_chain_spacing"
    case noNestedDoCatch = "no_nested_do_catch"
    case preferSwitchExpression = "prefer_switch_expression"
    case privateSetterAccess = "private_setter_access"
    case singleTryPerDoCatch = "single_try_per_do_catch"
    case viewBodyDeclarations = "view_body_declarations"
}
