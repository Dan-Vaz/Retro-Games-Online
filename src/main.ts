import './styles/tokens.css';
import './styles/app.css';

import { initNav } from './ui/nav';
import { initLibraryView } from './ui/library';
import { initRoomsView, refreshRoomGameSelect } from './ui/rooms';
import { initPlayerView } from './ui/player';

initPlayerView();
initLibraryView(refreshRoomGameSelect);
initRoomsView();
initNav(refreshRoomGameSelect);
