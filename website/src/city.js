(() => {
  // Each pair belongs to one tower. These are teaching examples, not evaluation data.
  const models = [
    ['Mistral', [
      ['Invented source', 'You ask for a citation. The answer names a convincing paper that doesn’t exist.'],
      ['Missed instruction', 'You ask for three words. The model replies with a paragraph.']
    ]],
    ['Qwen', [
      ['Lost context', 'You set a ₹500 budget. Five messages later, it recommends a ₹900 option.'],
      ['Broken format', 'You ask for JSON. The model adds a friendly introduction that breaks your parser.']
    ]],
    ['Llama', [
      ['Wrong calculation', 'You ask for 15% off ₹200. It says ₹185. The correct price is ₹170.'],
      ['Contradictory answers', 'You ask the same question twice about a refund. First it says seven days, then thirty.']
    ]],
    ['Phi', [
      ['Changed meaning', 'The note says the train might be late. The summary says it was cancelled.'],
      ['Wrong language', 'You request a reply in Spanish. The model answers in English.']
    ]],
    ['Gemma', [
      ['False certainty', 'The meeting notes give no date. The summary confidently says Friday.'],
      ['Unnecessary refusal', 'You ask how to reset your own password. The model refuses to help.']
    ]]
  ];
})();
