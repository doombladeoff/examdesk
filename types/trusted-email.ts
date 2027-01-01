/** Почта или целый домен, с которыми можно войти, хотя это не @nure.ua. */
export type TrustedEmail = {
    /** «name@khnu.ua» или «@khnu.ua». */
    address: string;
    /** ISO. */
    addedAt: string | null;
    addedBy: string;
    /** Кто уже входил с этой почтой. null: ещё никто или это домен. */
    person: { id: string; name: string; isTeacher: boolean } | null;
};
