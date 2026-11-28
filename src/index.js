import Resolver from '@forge/resolver';
import api, {route} from '@forge/api';
import {createCoachService} from './service.mjs';

const resolver=new Resolver();
const operations=createCoachService({requestJira:(path,options)=>api.asUser().requestJira(path,options),route});
for(const [name,handler] of Object.entries(operations))resolver.define(name,handler);
export const handler=resolver.getDefinitions();
