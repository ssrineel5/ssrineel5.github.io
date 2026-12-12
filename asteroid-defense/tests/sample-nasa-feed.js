/* A sample response in NASA NeoWs format, used by the tests so we can check
   our parsing code without internet. The two asteroids are made-up test
   objects ("TEST A", "TEST B") — the structure matches NASA's real API. */
const SAMPLE_NASA_FEED = {
  element_count: 2,
  near_earth_objects: {
    '2027-01-19': [
      {
        id: '9000002', name: '(TEST B)', nasa_jpl_url: 'https://ssd.jpl.nasa.gov/',
        absolute_magnitude_h: 25.1,
        estimated_diameter: { meters: { estimated_diameter_min: 22.1, estimated_diameter_max: 49.4 } },
        is_potentially_hazardous_asteroid: false,
        close_approach_data: [{
          close_approach_date: '2027-01-19', close_approach_date_full: '2027-Jan-19 17:40',
          relative_velocity: { kilometers_per_second: '8.53' },
          miss_distance: { kilometers: '1523000.2', lunar: '3.96' }, orbiting_body: 'Earth'
        }]
      },
      {
        id: '9000001', name: '(TEST A)', nasa_jpl_url: 'https://ssd.jpl.nasa.gov/',
        absolute_magnitude_h: 21.2,
        estimated_diameter: { meters: { estimated_diameter_min: 140.8, estimated_diameter_max: 314.9 } },
        is_potentially_hazardous_asteroid: true,
        close_approach_data: [{
          close_approach_date: '2027-01-19', close_approach_date_full: '2027-Jan-19 08:12',
          relative_velocity: { kilometers_per_second: '14.21' },
          miss_distance: { kilometers: '7012345.5', lunar: '18.24' }, orbiting_body: 'Earth'
        }]
      }
    ]
  }
};
if (typeof module !== 'undefined') module.exports = SAMPLE_NASA_FEED;
