import mitt from 'mitt';

// Define the types of events your app will have
type AppEvents = {
  'auth-token-expired': void;
};

// Create a single instance of the emitter to be used everywhere in your app
const eventEmitter = mitt<AppEvents>();

export default eventEmitter;