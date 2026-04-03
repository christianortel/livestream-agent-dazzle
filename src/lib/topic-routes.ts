const dedicatedTopicDestinations: Record<string, string> = {
  "anabolic-signaling-myostatin-igf": "/anabolic",
  "appearance-aesthetics": "/appearance",
  "bloodwork-interpretation": "/bloodwork",
  "cognition-focus-memory": "/cognition",
  "diet-phase-and-cutting": "/diet-phase",
  "endocrine-axis-recovery": "/endocrine",
  "estrogen-management": "/estrogen",
  "fertility-support": "/fertility",
  "gh-axis-secretagogues": "/gh-axis",
  "gut-inflammation-gi-repair": "/gut-inflammation",
  "immune-support-and-resilience": "/immune",
  "insulin-sensitivity": "/insulin",
  longevity: "/longevity",
  "metabolic-control-and-appetite": "/metabolic",
  nootropics: "/nootropics",
  "ped-risk-protocols-harm-reduction": "/ped-education",
  pharmacology: "/pharmacology",
  recovery: "/recovery",
  "sexual-health-libido": "/sexual-health",
  "sleep-stress-recovery-rhythm": "/sleep-stress",
  thyroid: "/thyroid",
  training: "/training",
};

export function getTopicDestinationPath(slug: string) {
  return dedicatedTopicDestinations[slug] ?? `/topics/${slug}`;
}

export function hasDedicatedTopicDestination(slug: string) {
  return slug in dedicatedTopicDestinations;
}
