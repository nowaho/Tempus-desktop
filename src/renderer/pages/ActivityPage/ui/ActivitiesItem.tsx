import { ServiceText } from "@/shared/ui";
import type { Activity } from "@/entities/Activity";
import { ActivityCard, useActivities } from "@/entities/Activity";

interface ActivitiesItemsProps {
  search?: string;
  onEdit?: (activity: Activity) => void;
  onDelete?: (activity: Activity) => void;
}

export function ActivitiesItems({
  search,
  onEdit,
  onDelete,
}: ActivitiesItemsProps) {
  const trimmedSearch = search?.trim() ?? "";
  const { data, isPending, isError, error } = useActivities(
    trimmedSearch ? { search: trimmedSearch } : undefined,
  );

  if (isPending) {
    return null;
  }

  if (isError) {
    return (
      <ServiceText variant="destructive" role="alert">
        {error?.message ?? "Could not load activities."}
      </ServiceText>
    );
  }

  if (!data) {
    return null;
  }

  if (data.items.length === 0) {
    return <p className="text-sm text-muted-foreground">No activities</p>;
  }

  return (
    <>
      {data.items.map((activity) => (
        <ActivityCard
          key={activity.id}
          activity={activity}
          onEdit={onEdit}
          onDelete={onDelete}
        />
      ))}
    </>
  );
}
