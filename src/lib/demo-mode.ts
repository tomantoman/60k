export function isDemoDeployment() {
  return process.env.UNIHUB_DEMO_MODE === "1";
}

export function isDemoLoginEnabled() {
  return isDemoDeployment() || process.env.NODE_ENV === "development";
}
