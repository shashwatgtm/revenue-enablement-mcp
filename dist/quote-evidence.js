"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.readQuote = readQuote;
const approved = '(?:current|signed|approved)';
const document = '(?:written )?(?:quote|offer|order form)';
const approval = new RegExp(String.raw `^(?:(?:the|this|that|our|their)\s+)?(?:(?:rival|competitor|implementation)\s+)?(?:${document}(?:\s+#\w+)?|it)\s+(?:is|remains|has been)\s+${approved}(?:\s+and\s+${approved})?[.]?$`, 'i');
const quoteId = (text) => text.match(/(?:quote|offer|order form)\s+#([\w-]+)/i)?.[1].toLowerCase();
const distinctOlder = /\b(?:old|older|original|prior|previous) (?:written |signed )?(?:quote|offer|order form)\b/i;
const distinctCurrent = /\b(?:current|replacement|new) (?:written |signed |approved )*(?:quote|offer|order form)\b/i;
function readQuote(text, readClaim, unrelated = () => false) {
    const notes = text.replace(/\\(?=[.!?](?:\s|$))/g, '').split(/[;\n]|(?<=[.!?])\s+/).map(note => note.trim()).filter(Boolean);
    const claims = notes.flatMap((note, index) => {
        const claim = readClaim(note);
        return claim ? [{ ...claim, index, id: quoteId(note), separate: distinctCurrent.test(note), blocked: false }] : [];
    });
    const priced = new Set(claims.map(claim => claim.index));
    for (const [index, note] of notes.entries()) {
        if (priced.has(index) || unrelated(note))
            continue;
        // Attribute the whole note only when it has a single reference.
        // With multiple clauses the remaining wording may refer to any quote.
        const oneReference = !/[,()]|\b(?:and|but|while|whereas)\b/i.test(note);
        const id = oneReference ? quoteId(note) : undefined;
        const refersTo = id
            ? claims.filter(claim => claim.id === id || !claim.id)
            : oneReference && distinctOlder.test(note) ? claims.filter(claim => !claim.separate) : claims;
        if (approval.test(note) && refersTo.length === 1)
            refersTo[0].current = true;
        else if (!approval.test(note))
            for (const claim of refersTo)
                claim.blocked = true;
    }
    const supported = claims.filter(claim => claim.current && !claim.blocked);
    return supported.length === 1 ? supported[0].value : null;
}
//# sourceMappingURL=quote-evidence.js.map