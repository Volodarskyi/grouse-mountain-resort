import drawerStore from "./reducers/drawerStore";
import modalStore from "./reducers/modalStore";
import loadingStore from "./reducers/loadingStore";

export const RootStore = {
    drawerStore,
    modalStore,
    loadingStore,
};

export type RootStoreType = typeof RootStore;
