import { ServiceText } from "@/shared/ui";
import { Code } from "@/shared/ui/shadcn/code";
import example from "../model/example.json";

const exampleJson = JSON.stringify(example, null, 2);

export function ImportExample() {
  return (
    <details className="w-full max-w-2xl">
      <summary className="cursor-pointer  font-medium">
        View example JSON
      </summary>
      <ServiceText variant="inform" className="my-2 leading-relaxed">
        Use Unix timestamps in milliseconds for sessions and pauses. For activities only,
        set both <code>sessions</code> and <code>pauses</code> to <code>[]</code>.
      </ServiceText>
      <Code label="tempus-example.json">{exampleJson}</Code>
    </details>
  );
}
