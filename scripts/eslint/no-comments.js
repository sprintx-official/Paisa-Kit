const MEMBER_CONTAINERS = new Set([
  "ClassBody",
  "TSInterfaceBody",
  "TSTypeLiteral",
  "TSTypeAliasDeclaration",
  "TSUnionType",
  "TSEnumDeclaration",
]);

function isInsideExport(node) {
  for (let current = node; current; current = current.parent) {
    if (current.type === "ExportNamedDeclaration" || current.type === "ExportDefaultDeclaration") {
      return true;
    }
  }
  return false;
}

export default {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      comment:
        "Comments are not allowed. Delete it, or record the decision in an ADR (docs/adr). See ADR 0001.",
      jsdoc:
        "JSDoc is only allowed on exported public API declarations and their members. See ADR 0001.",
    },
  },
  create(context) {
    const { sourceCode } = context;

    function isPublicApiDoc(comment) {
      if (comment.type !== "Block" || !comment.value.startsWith("*")) return false;
      const container = sourceCode.getNodeByRangeIndex(comment.range[0]);
      if (!container || container.type === "Program") {
        return sourceCode.getTokenAfter(comment)?.value === "export";
      }
      return MEMBER_CONTAINERS.has(container.type) && isInsideExport(container);
    }

    return {
      "Program:exit"() {
        for (const comment of sourceCode.getAllComments()) {
          if (comment.type === "Shebang" || isPublicApiDoc(comment)) continue;
          const isJsdoc = comment.type === "Block" && comment.value.startsWith("*");
          context.report({ loc: comment.loc, messageId: isJsdoc ? "jsdoc" : "comment" });
        }
      },
    };
  },
};
