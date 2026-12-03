import type { Errors, FlightsState } from '@/stores/types'
import { defineStore } from 'pinia'
import { clone, concat, isEmpty, isNull, some } from 'lodash-es'
import { requestJSON } from '@/stores/modules/root'
import type {
  FlightJSONDown,
  FlightListItemJSONDown,
  FlightListItemMessageJSONDown,
} from '@/stores/coding'
import {
  editableFlightToJSON,
  flightFromJSON,
  flightListItemFromJSON,
  flightListItemMessageJSONDownSchema,
} from '@/stores/coding'
import {
  anythingToError,
  loadAPIResponseBodyOrReturnErrors,
  loadAPIResponseBodyOrThrowErrors,
} from '@/stores/utils'
import { notifySentry } from '@/utils/errors'
import type { EditableFlight, Flight } from '@/types'
import { Ok, Result } from 'ts-results'
import { useAuthStore } from '@/stores/modules/auth'

const initialState: FlightsState = {
  flights: null,
  flightsLoading: false,
  flightsError: null,
  flightsSubscription: null,
}

export const useFlightsStore = defineStore('flights', {
  state: () => clone(initialState),
  getters: {
    /** @return Whether the list of Flights has been loaded. */
    flightsLoaded: (state) =>
      !isNull(state.flights) && !state.flightsLoading && isNull(state.flightsError),

    /** @return True if the current pilot has no Flights. */
    noFlights: (state) => isEmpty(state.flights),

    sortedFlights: (state) =>
      isNull(state.flights)
        ? []
        : state.flights.sort((a, b) => b.date.toMillis() - a.date.toMillis()),
  },

  actions: {
    reset(): void {
      this.flightsSubscription?.unsubscribe()
      this.$patch(initialState)
    },

    /**
     * Loads Flights for the current Pilot. Does nothing if flights are already
     * loading.
     *
     * @throws If an HTTP error occurs.
     */

    async loadFlights(): Promise<void> {
      if (this.flightsLoading) return

      this.reset()
      try {
        const result = await requestJSON<FlightListItemJSONDown[]>({
          path: '/pilot/flights.json',
        })
        const flights = loadAPIResponseBodyOrThrowErrors(result).map((flight) =>
          flightListItemFromJSON(flight),
        )
        this.$patch({
          flights,
          flightsLoading: false,
          flightsError: null,
          flightsSubscription: this.createFlightsSubscription(),
        })
      } catch (error) {
        this.$patch({
          flights: [],
          flightsLoading: false,
          flightsError: anythingToError(error),
        })
        notifySentry(error, 'flightsStore.loadFlights')
      }
    },

    /**
     * Adds a flight for the logged-in Pilot.
     * @param flight Flight data to save.
     * @return A Result containing the new Flight if successful, or validation
     * errors if failed.
     * @throws If an HTTP error occurs.
     */

    async createFlight(flight: EditableFlight): Promise<Result<Flight, Errors>> {
      const result = await requestJSON<FlightJSONDown>({
        method: 'post',
        path: '/pilot/flights.json',
        body: { flight: editableFlightToJSON(flight) },
      })

      const flightResult = loadAPIResponseBodyOrReturnErrors(result)
      if (flightResult.ok) {
        await this.loadFlights()
        return new Ok(flightFromJSON(flightResult.val))
      }
      return flightResult
    },

    createFlightsSubscription() {
      const auth = useAuthStore()

      if (this.flightsSubscription) this.flightsSubscription.unsubscribe()
      return (
        auth.actionCableConsumer?.subscriptions.create(
          {
            channel: 'FlightsChannel',
          },
          {
            received: (flightJSON: string) => {
              this.flightsSubscriptionMessage(
                flightListItemMessageJSONDownSchema.parse(JSON.parse(flightJSON)),
              )
            },
          },
        ) ?? null
      )
    },

    flightsSubscriptionMessage(flightJSON: FlightListItemMessageJSONDown) {
      if (isNull(this.flights)) return

      let flights
      if (flightJSON['destroyed?']) {
        flights = this.flights.filter((p) => p.UUID !== flightJSON.uuid)
      } else if (some(this.flights, (p) => p.UUID === flightJSON.uuid)) {
        flights = [
          ...this.flights.filter((p) => p.UUID !== flightJSON.uuid),
          flightListItemFromJSON(flightJSON),
        ]
      } else {
        flights = concat(this.flights, flightListItemFromJSON(flightJSON))
      }
      this.$patch({ flights })
    },
  },
})
