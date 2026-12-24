import { ActivityPlan } from "@/widgets/ActivityPlan";
import { PluginViewSlot } from "@/widgets/PluginViews";
import { WeeklyResult } from "@/widgets/WeeklyResult";
import { SessionTableWidget } from "@/widgets/SessionTableWidget";
import { StatsHeader, MiniFocusTimer } from "./index";
import { motion } from "framer-motion";

function OverviewPage() {
  return (
    <motion.main 
      className="flex w-full min-w-0 flex-col gap-6 pb-6 text-foreground"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <StatsHeader />
      <div className="grid w-full grid-cols-1 min-[1400px]:grid-cols-2 gap-6">
        <MiniFocusTimer className="rounded-[24px] border border-border bg-surface p-5 sm:p-6" />
        <SessionTableWidget
          className="rounded-[24px] border border-border bg-surface p-5 sm:p-6"
          variant="short"
        />
      </div>
      <div className="flex w-full flex-col xl:flex-row gap-6">
        <ActivityPlan
          className="rounded-[24px] border border-border bg-surface p-5 sm:p-[30px]"
          actionClassName=""
        />
        <WeeklyResult className="rounded-[24px] border border-border bg-surface p-5 sm:p-[30px] min-w-0 flex-1" />
      </div>
      <PluginViewSlot slot="overview.widget" />
    </motion.main>
  )
}

export const Component = OverviewPage
