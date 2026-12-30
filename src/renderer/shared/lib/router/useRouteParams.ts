import { useParams } from "react-router-dom";
import type { PathParams } from "@/shared/model/routes";

/** The pattern selects the parameter type. React Router reads the current match. */
export function useRouteParams<Path extends keyof PathParams>(_route: Path) {
  return useParams<PathParams[Path]>();
}
