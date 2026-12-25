import { useEvents } from "../firebase/useEvents";
import { PageTitle } from "../PageTitle";
import { AgendaList } from "../schedule/AgendaList";
import { useVenueNow } from "../schedule/useVenueNow";

export default function AgendaScreen() {
  const { state, retry } = useEvents();
  const now = useVenueNow();

  return (
    <>
      <PageTitle>National Specialty Schedule</PageTitle>
      <AgendaList state={state} retry={retry} now={now} />
    </>
  );
}
