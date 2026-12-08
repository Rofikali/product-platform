import {defineConfig} from 'vitest/config';
import {buildProfile,validationAlias} from './build-profile.mjs';
export default defineConfig({resolve:{alias:validationAlias(buildProfile())}});
