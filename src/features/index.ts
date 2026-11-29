import type { FeatureModule } from '../core/types';
import { ColourModule } from './colour';
import { MediaModule } from './media';
import { MotorModule } from './motor';
import { NavigationModule } from './navigation';
import { ProfilesModule } from './profiles';
import { ReadingModule } from './reading';
import { SettingsModule } from './settings';
import { SpeechModule } from './speech';
import { TextModule } from './text';
import { ZoomModule } from './zoom';

/** Fresh instances so two widgets on one page never share mutable state. */
export function defaultModules(): FeatureModule[] {
  return [
    new ProfilesModule(),
    new TextModule(),
    new ZoomModule(),
    new ColourModule(),
    new MediaModule(),
    new MotorModule(),
    new NavigationModule(),
    new SpeechModule(),
    new ReadingModule(),
    new SettingsModule(),
  ];
}
