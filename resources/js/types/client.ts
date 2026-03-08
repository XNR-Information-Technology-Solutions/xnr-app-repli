export type ClientDetail = {
    id: number;
    name: string;
    slug: string;
    email: string | null;
    phone: string | null;
    website: string | null;
    address: string | null;
    industry: string | null;
    status: 'active' | 'inactive';
    notes: string | null;
};
