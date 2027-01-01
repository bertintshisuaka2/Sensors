# Industrial sensor workshop

An interactive platform for learning industrial sensors: wiring (PNP, NPN, 2-wire, 4-wire), wire colours and M12 pins, a catalogue of 30 sensor types with a photo and an application for each, simulators, and connecting sensors to a PLC and a drive.

## Run it

Download the repository and open `index.html` in a browser. There is nothing to install or build.

## Files

| File | Contents |
| --- | --- |
| `index.html` | Page layout and styles |
| `app.js` | Sensor catalogue, wiring bench and simulators |
| `applications.js` | One worked application per sensor |
| `photos.js`, `photos/` | Sensor photos with their author, licence and source |
| `trainer.js`, `trainer-lessons.js` | Guided trainer and its lessons |

`trainer.js` relies on the order of the sensors in `app.js`, so keep that order when you edit.

## Safety

The simulators are simplified. On a real machine, follow the manuals of your parts, especially for safety circuits.

## Photo credits

The photos come from Wikimedia Commons and were resized. Each keeps its own licence. The author, licence and source of each photo are in `photos.js` and shown under the photo in the app.
