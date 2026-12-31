import { StatisticsContext } from "@/entities/Statistic";
import { StatisticsFilters } from "@/widgets/StatisticsFilters";
import { AverageSessionStatistic } from "@/features/statistic/averageSessionStatistic";
import { FocusIndexStatistic } from "@/features/statistic/focusIndexStatistic";
import { MostActiveHoursStatistic } from "@/features/statistic/mostActiveHoursStatistic";
import { SessionsActiveChart } from "@/features/statistic/SessionsActiveChart";
import { SessionsCreatedStatistic } from "@/features/statistic/sessionsCreatedStatistic";
import { ActivityPeriodStatistic } from "@/widgets/ActivityPeriodStatistic";
import { useStatisticsData } from "../model/useStatisticsData";
import { motion, AnimatePresence } from "framer-motion";

function StatisticsPage() {
  const data = useStatisticsData();
  const { range } = data.filters;

  return (
    <motion.main
      className="flex w-full min-w-0 flex-col gap-6 pb-6 text-foreground"
      aria-labelledby="statistics-title"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <StatisticsFilters
        {...data}
        count={data.context.sessions.length}
        disabled={data.context.isLoading || !!data.context.error}
      />

      <AnimatePresence mode="wait">
        <motion.div
          key={`${range.from}-${range.to}`}
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: -10 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full min-w-0 flex-col gap-6"
        >
          <StatisticsContext.Provider value={data.context}>
            <div className="flex w-full min-w-0 flex-wrap gap-6">
              <SessionsCreatedStatistic
                range={range}
                className="max-w-[calc(25%-1.125rem)]"
              />
              <FocusIndexStatistic
                className="max-w-[calc(25%-1.125rem)]"
                range={range}
              />
              <AverageSessionStatistic
                range={range}
                className="max-w-[calc(25%-1.125rem)]"
              />
              <MostActiveHoursStatistic
                range={range}
                className="max-w-[calc(25%-1.125rem)]"
              />
            </div>
            <ActivityPeriodStatistic range={range} />
            <SessionsActiveChart range={range} />
          </StatisticsContext.Provider>
        </motion.div>
      </AnimatePresence>
    </motion.main>
  );
}

export const Component = StatisticsPage;
