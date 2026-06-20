export type LanguageEntry = {
  网络用语: string;
  字面释义: string;
  核心情绪: string;
  情绪细分: string[];
  对应诗句: string;
};

export type Scene =
  | "selecting"
  | "absorbing"
  | "matchReady"
  | "melting"
  | "defrosted"
  | "collecting"
  | "specimen";
