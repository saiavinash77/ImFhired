output "vpc_id" {
  value = aws_vpc.main.id
}

output "postgres_endpoint" {
  value = aws_db_instance.postgres.address
}

output "redis_endpoint" {
  value = aws_elasticache_cluster.redis.cache_nodes[0].address
}

output "assets_bucket_name" {
  value = aws_s3_bucket.assets.bucket
}

output "ecs_cluster_name" {
  value = aws_ecs_cluster.main.name
}
