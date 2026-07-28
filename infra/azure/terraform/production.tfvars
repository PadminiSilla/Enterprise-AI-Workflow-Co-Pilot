environment = "production"
location = "eastus"
resource_group_name = "enterprise-ai-prod-rg"
cluster_name = "enterprise-ai-prod-aks"
acr_name = "enterpriseaiprodacr"
key_vault_name = "enterprise-ai-prod-kv"
node_count = 3
node_vm_size = "Standard_D8s_v4"
tags = {
  project     = "enterprise-ai-workflow-copilot"
  environment = "production"
}
