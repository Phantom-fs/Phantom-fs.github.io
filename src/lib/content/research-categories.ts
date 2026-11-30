export const researchCategories = [
  'Healthcare & Clinical AI',
  'Multimodal & Human-Centered AI',
  'Privacy, Trust & Safety',
  'Speech, Audio & Synthetic Media',
  'Earth & Agricultural Intelligence',
  'Scientific & Applied AI'
] as const;

export const orderedCategories = (values: string[]) => [
  ...researchCategories.filter((category) => values.includes(category)),
  ...values.filter(
    (value) => !researchCategories.some((category) => category === value)
  )
];
