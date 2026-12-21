CREATE TABLE queue_state (
 id integer PRIMARY KEY CHECK (id=1),
 body text,
 revision bigint NOT NULL DEFAULT 0
);
INSERT INTO queue_state(id) VALUES (1);
