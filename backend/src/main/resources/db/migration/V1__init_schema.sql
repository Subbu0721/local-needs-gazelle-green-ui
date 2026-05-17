create table users (
    id bigint not null auto_increment,
    name varchar(120) not null,
    email varchar(255) not null,
    password_hash varchar(255) not null,
    role varchar(32) not null,
    latitude double not null,
    longitude double not null,
    area_name varchar(120) not null,
    subscription_active boolean not null default false,
    created_at datetime(6) not null default current_timestamp(6),
    primary key (id),
    constraint uk_users_email unique (email)
);

create table needs (
    id bigint not null auto_increment,
    title varchar(160) not null,
    description varchar(2000) not null,
    category varchar(64) not null,
    latitude double not null,
    longitude double not null,
    area_name varchar(120) not null,
    created_by_id bigint not null,
    created_at datetime(6) not null default current_timestamp(6),
    primary key (id),
    constraint fk_needs_created_by foreign key (created_by_id) references users (id)
);

create table votes (
    id bigint not null auto_increment,
    need_id bigint not null,
    user_id bigint not null,
    created_at datetime(6) not null default current_timestamp(6),
    primary key (id),
    constraint uk_votes_need_user unique (need_id, user_id),
    constraint fk_votes_need foreign key (need_id) references needs (id),
    constraint fk_votes_user foreign key (user_id) references users (id)
);

create index idx_user_email on users (email);
create index idx_need_location on needs (latitude, longitude);
create index idx_need_created on needs (created_at);
create index idx_vote_created on votes (created_at);
