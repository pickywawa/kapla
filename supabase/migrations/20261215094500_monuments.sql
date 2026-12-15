-- Preserve all existing IDs and votes.
insert into kapla.designs (id,preset) values ('colisee',-1),('tour-eiffel',0)
on conflict (id) do nothing;
